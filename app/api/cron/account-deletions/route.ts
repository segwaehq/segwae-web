import { NextResponse } from 'next/server'
import { deleteAccount, findDueAccounts } from '@/lib/accountDeletion'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 60

// Per run. Anything left over is picked up the next day.
const MAX_ACCOUNTS_PER_RUN = 10

/**
 * GET /api/cron/account-deletions — run daily by Vercel Cron (vercel.json).
 * Vercel sends "Authorization: Bearer <CRON_SECRET>" when the CRON_SECRET
 * environment variable is set; every other caller gets 401.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let due: string[]
  try {
    due = await findDueAccounts(MAX_ACCOUNTS_PER_RUN)
  } catch (err) {
    console.error('[account-deletions]', err)
    return NextResponse.json({ error: 'Could not load accounts due for deletion' }, { status: 500 })
  }

  const results = []
  for (const userId of due) {
    const result = await deleteAccount(userId)
    results.push(result)
    if (result.status === 'failed') console.error('[account-deletions] failed', result)
  }

  const summary = {
    processed: results.length,
    deleted: results.filter((r) => r.status === 'deleted').length,
    skipped: results.filter((r) => r.status === 'skipped').length,
    failed: results.filter((r) => r.status === 'failed').length,
    results,
  }
  console.log('[account-deletions]', JSON.stringify(summary))
  // 500 when anything failed, so it shows up as an error in Vercel's cron log.
  return NextResponse.json(summary, { status: summary.failed ? 500 : 200 })
}
