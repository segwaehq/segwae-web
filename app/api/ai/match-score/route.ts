import { NextResponse } from 'next/server'
import { getRequestUser } from '@/lib/supabase/api-auth'
import { getMatchScore } from '@/lib/ai/resume-tools'
import { resolveResumeInput } from '@/lib/ai/resume-input'
import { consumeMatchScore, refundMatchScore, MATCH_SCORE_DAILY_CAP } from '@/lib/ai/matchUsage'

export const runtime = 'nodejs'
export const maxDuration = 60

export async function POST(request: Request) {
  const user = await getRequestUser(request)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const jobDescription: string = body?.jobDescription ?? ''

  if (!jobDescription.trim()) {
    return NextResponse.json({ error: 'jobDescription is required' }, { status: 400 })
  }

  let resume
  try {
    resume = await resolveResumeInput(body)
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid resume input' },
      { status: 400 },
    )
  }
  if (!resume.resumeText && !resume.resumePdfBase64) {
    return NextResponse.json(
      { error: 'A resume is required (text, PDF, or a saved resume)' },
      { status: 400 },
    )
  }

  // Claimed only after input validation, so bad requests never use up the cap.
  if (!(await consumeMatchScore(user.id))) {
    return NextResponse.json(
      {
        error: 'daily_limit',
        message: `You've used today's ${MATCH_SCORE_DAILY_CAP} free match scores. They reset at midnight (Lagos time), so try again tomorrow.`,
      },
      { status: 429 },
    )
  }

  try {
    const result = await getMatchScore({
      jobTitle: body?.jobTitle,
      company: body?.company,
      jobDescription,
      ...resume,
    })
    return NextResponse.json({ result })
  } catch (err) {
    await refundMatchScore(user.id) // a failed score never counts toward the cap
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to score match' },
      { status: 500 },
    )
  }
}
