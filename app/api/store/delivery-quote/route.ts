import { NextResponse } from 'next/server'
import { getRequestUser } from '@/lib/supabase/api-auth'
import { getFezDeliveryQuote } from '@/lib/fez'

export const runtime = 'nodejs'
export const maxDuration = 30

// Cards ship from Lagos. Fixed server-side so callers can't price other routes.
const PICKUP_STATE = 'Lagos'
const DEFAULT_WEIGHT_KG = 0.5 // one NFC card parcel
const MAX_WEIGHT_KG = 20

// State names as the app sends them, e.g. "Lagos", "Akwa Ibom", "FCT".
const STATE_RE = /^[A-Za-z][A-Za-z .'-]{1,39}$/

/**
 * POST /api/store/delivery-quote  (signed-in users; mobile sends a Bearer token)
 * body: { deliveryState: string, weightKg?: number }
 * 200 → { price_kobo, estimated_delivery_days }
 */
export async function POST(request: Request) {
  const user = await getRequestUser(request)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const deliveryState = typeof body?.deliveryState === 'string' ? body.deliveryState.trim() : ''
  if (!STATE_RE.test(deliveryState)) {
    return NextResponse.json({ error: 'A valid deliveryState is required' }, { status: 400 })
  }

  let weightKg = DEFAULT_WEIGHT_KG
  if (body?.weightKg !== undefined) {
    const w = Number(body.weightKg)
    if (!Number.isFinite(w) || w <= 0 || w > MAX_WEIGHT_KG) {
      return NextResponse.json({ error: 'Invalid weightKg' }, { status: 400 })
    }
    weightKg = w
  }

  try {
    const quote = await getFezDeliveryQuote({
      pickupState: PICKUP_STATE,
      deliveryState,
      weightKg,
    })
    if (!quote) {
      return NextResponse.json(
        { error: 'no_quote', message: 'Could not get a delivery fee for that state.' },
        { status: 422 },
      )
    }
    return NextResponse.json(quote)
  } catch (err) {
    console.error('Delivery quote error:', err)
    return NextResponse.json(
      { error: 'Delivery pricing is unavailable right now.' },
      { status: 503 },
    )
  }
}
