/**
 * AI pass plans — server-authoritative price (kobo), cap, and validity. Tunable.
 * Kept free of any Supabase import so public pages (e.g. /terms) can read the
 * prices without pulling in the service-role client.
 */
export const PASS_PLANS = {
  sprint: { label: 'Sprint Pass', amountKobo: 250_000, generations_cap: 8, days: 7 },
  job_hunt: { label: 'Job-Hunt Pass', amountKobo: 500_000, generations_cap: 20, days: 30 },
  topup: { label: 'Top-up (5 tailors)', amountKobo: 150_000, generations_cap: 5, days: null },
} as const

export type PlanKey = keyof typeof PASS_PLANS

/**
 * Free Match Scores per user per day (resets at midnight Africa/Lagos). Not
 * raised by passes. Enforced in lib/ai/matchUsage.ts; lives here so client
 * pages and /terms can show it.
 */
export const MATCH_SCORE_DAILY_CAP = 20
