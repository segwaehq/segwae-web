import { supabaseAdmin as admin } from '@/lib/supabase/service'
import { MATCH_SCORE_DAILY_CAP } from '@/lib/ai/passPlans'

/**
 * Daily cap for the free Match Score (Haiku); the number lives in passPlans.ts.
 * Not tied to passes: buying a pass doesn't raise it. Resets at midnight
 * Africa/Lagos (see the SQL function). Backed by
 * migrations/2026-12-02_match_score_daily_cap.sql. Server-only.
 */
export { MATCH_SCORE_DAILY_CAP }

/**
 * Claims one Match Score for today. Returns false when the user is at the cap.
 *
 * Fails OPEN: if the check itself errors (e.g. the migration hasn't been run
 * yet), the request is allowed and the error is logged. Match Score is the free
 * hook on job pages, so a DB hiccup must not break it.
 */
export async function consumeMatchScore(userId: string): Promise<boolean> {
  const { data, error } = await admin.rpc('consume_match_score', {
    p_user_id: userId,
    p_cap: MATCH_SCORE_DAILY_CAP,
  })
  if (error) {
    console.error('[match-score] daily cap check failed, allowing request:', error.message)
    return true
  }
  return data === true
}

/** Best-effort: gives back today's claimed score when the AI call fails. */
export async function refundMatchScore(userId: string): Promise<void> {
  const { error } = await admin.rpc('refund_match_score', { p_user_id: userId })
  if (error) console.error('[match-score] refund failed:', error.message)
}
