import { supabaseAdmin as admin } from '@/lib/supabase/service'
import { listR2Keys, deleteR2Keys } from '@/lib/r2'

/**
 * Account deletion (server-only). Run daily by /api/cron/account-deletions for
 * accounts whose 48-hour grace period has ended:
 *   1. delete the person's files (Supabase Storage + Cloudflare R2);
 *   2. delete everything else in one database transaction
 *      (delete_user_account, migrations/2026-12-03_account_deletion.sql).
 * If step 1 fails nothing in the database is touched, and the account is
 * retried on the next run. Deleting files is idempotent.
 */

/** Where a user's files live. Keep in sync with the upload code (web + app). */
function storageFolders(userId: string): Array<[bucket: string, folder: string]> {
  return [
    ['avatars', userId],              // app: <uid>/<file>
    ['covers', userId],
    ['resumes', userId],
    ['profile_video', userId],
    ['user-uploads', `resumes/${userId}`], // web dashboard resumes
  ]
}

function r2Prefixes(userId: string): string[] {
  return [
    `avatars/${userId}/`,       // web avatar upload
    `company-logos/${userId}/`, // web company logo upload
  ]
}

/** All file paths under a Storage folder, including sub-folders. */
async function listStorageFiles(bucket: string, folder: string): Promise<string[]> {
  const files: string[] = []
  const pending = [folder]
  while (pending.length) {
    const dir = pending.pop()!
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await admin.storage.from(bucket).list(dir, { limit: 1000, offset })
      if (error) throw new Error(`list ${bucket}/${dir}: ${error.message}`)
      for (const item of data ?? []) {
        const path = `${dir}/${item.name}`
        // Folders come back without an id.
        if (item.id === null) pending.push(path)
        else files.push(path)
      }
      if (!data || data.length < 1000) break
    }
  }
  return files
}

export type UserFiles = { storage: Array<{ bucket: string; paths: string[] }>; r2: string[] }

/** Finds every file belonging to the user. Read-only. */
export async function findUserFiles(userId: string): Promise<UserFiles> {
  const storage: UserFiles['storage'] = []
  for (const [bucket, folder] of storageFolders(userId)) {
    const paths = await listStorageFiles(bucket, folder)
    if (paths.length) storage.push({ bucket, paths })
  }
  const r2: string[] = []
  for (const prefix of r2Prefixes(userId)) r2.push(...(await listR2Keys(prefix)))
  return { storage, r2 }
}

async function deleteUserFiles(files: UserFiles): Promise<void> {
  for (const { bucket, paths } of files.storage) {
    for (let i = 0; i < paths.length; i += 1000) {
      const { error } = await admin.storage.from(bucket).remove(paths.slice(i, i + 1000))
      if (error) throw new Error(`remove from ${bucket}: ${error.message}`)
    }
  }
  if (files.r2.length) await deleteR2Keys(files.r2)
}

/** Accounts whose grace period has ended, oldest first. */
export async function findDueAccounts(limit: number): Promise<string[]> {
  const { data, error } = await admin
    .from('users')
    .select('id')
    .not('deletion_scheduled_for', 'is', null)
    .lte('deletion_scheduled_for', new Date().toISOString())
    .order('deletion_scheduled_for', { ascending: true })
    .limit(limit)
  if (error) throw new Error(`find due accounts: ${error.message}`)
  return (data ?? []).map((u) => u.id as string)
}

/** Re-checks right before deleting, in case the person cancelled. */
async function isStillDue(userId: string): Promise<boolean> {
  const { data, error } = await admin
    .from('users')
    .select('deletion_scheduled_for')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw new Error(`re-check ${userId}: ${error.message}`)
  const at = data?.deletion_scheduled_for as string | null | undefined
  return !!at && Date.parse(at) <= Date.now()
}

export type DeletionResult =
  | { userId: string; status: 'deleted'; files: number }
  | { userId: string; status: 'skipped'; reason: string }
  | { userId: string; status: 'failed'; error: string }

/** Deletes one account: files first, then the database (one transaction). */
export async function deleteAccount(userId: string): Promise<DeletionResult> {
  try {
    if (!(await isStillDue(userId))) {
      return { userId, status: 'skipped', reason: 'cancelled or not due' }
    }
    const files = await findUserFiles(userId)
    await deleteUserFiles(files)

    const { error } = await admin.rpc('delete_user_account', { p_user_id: userId })
    if (error) throw new Error(`delete_user_account: ${error.message}`)

    const fileCount = files.storage.reduce((n, s) => n + s.paths.length, 0) + files.r2.length
    return { userId, status: 'deleted', files: fileCount }
  } catch (err) {
    return { userId, status: 'failed', error: err instanceof Error ? err.message : String(err) }
  }
}
