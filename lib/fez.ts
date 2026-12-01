// Server-side Fez Delivery client.
//
// The Fez credentials (FEZ_USER_ID / FEZ_PASSWORD / FEZ_SECRET_KEY) must only
// ever live on the server. The mobile app used to call Fez directly with these
// bundled in its .env asset, which made them extractable from the APK; it now
// asks /api/store/delivery-quote instead.
//
// Docs: https://fez-delivery-co.gitbook.io/fezcorporate-api-docs

const FEZ_BASE_URL = 'https://api.fezdelivery.co/v1'

// Never trust Fez's expireToken blindly: it has no timezone, and serverless
// instances run in UTC. Cap the cache well inside any plausible lifetime; a
// 401 still triggers one forced re-auth below.
const MAX_TOKEN_CACHE_MS = 20 * 60 * 1000
const DEFAULT_ETA_DAYS = 3

let cachedToken: string | null = null
let cachedTokenExpiresAt = 0

function credentials() {
  const userId = process.env.FEZ_USER_ID
  const password = process.env.FEZ_PASSWORD
  const secretKey = process.env.FEZ_SECRET_KEY
  if (!userId || !password || !secretKey) {
    throw new Error('Fez is not configured (FEZ_USER_ID / FEZ_PASSWORD / FEZ_SECRET_KEY).')
  }
  return { userId, password, secretKey }
}

async function authenticate(force = false): Promise<string> {
  const now = Date.now()
  if (!force && cachedToken && now < cachedTokenExpiresAt) return cachedToken

  const { userId, password } = credentials()
  const res = await fetch(`${FEZ_BASE_URL}/user/authenticate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId, password }),
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Fez login failed: ${res.status}`)

  const data = await res.json()
  if (data?.status !== 'Success') {
    throw new Error(`Fez login error: ${data?.description ?? 'unknown'}`)
  }
  const token = String(data?.authDetails?.authToken ?? '')
  if (!token) throw new Error('Fez login returned no token')

  // "YYYY-MM-DD HH:mm:ss"; fall back to the cap if it doesn't parse.
  const parsed = Date.parse(String(data?.authDetails?.expireToken ?? '').replace(' ', 'T'))
  const capped = now + MAX_TOKEN_CACHE_MS
  cachedToken = token
  cachedTokenExpiresAt = Number.isFinite(parsed) ? Math.min(parsed, capped) : capped
  return token
}

/** POST to Fez with auth; on 401 re-authenticates once and retries. */
async function fezPost(path: string, body: unknown): Promise<Response> {
  const { secretKey } = credentials()
  const send = (token: string) =>
    fetch(`${FEZ_BASE_URL}${path}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'secret-key': secretKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    })

  let res = await send(await authenticate())
  if (res.status === 401) {
    cachedToken = null
    res = await send(await authenticate(true))
  }
  return res
}

/** "2 - 5 day(s)" → 5 (the conservative upper bound). */
function parseEtaDays(eta: unknown): number {
  const nums = String(eta ?? '').match(/\d+/g)?.map(Number) ?? []
  return nums.length ? Math.max(...nums) : DEFAULT_ETA_DAYS
}

export type FezQuote = {
  /** Delivery fee in kobo. */
  price_kobo: number
  estimated_delivery_days: number
}

/**
 * Delivery fee (+ ETA) for a parcel between two Nigerian states.
 * Returns null when Fez can't price the route (mirrors the app's old behaviour).
 * Throws only on configuration / auth failures.
 */
export async function getFezDeliveryQuote(opts: {
  pickupState: string
  deliveryState: string
  weightKg: number
}): Promise<FezQuote | null> {
  const costRes = await fezPost('/order/cost', {
    state: opts.deliveryState,
    pickUpState: opts.pickupState,
    weight: opts.weightKg,
  })
  if (!costRes.ok) {
    console.error('Fez cost failed:', costRes.status)
    return null
  }
  const costData = await costRes.json()
  if (costData?.status !== 'Success') {
    console.error('Fez cost error:', costData?.description)
    return null
  }

  // Fez returns `Cost` as either an array of { cost } or a single { cost }.
  const raw = costData.Cost
  const costValue = Array.isArray(raw) ? raw[0]?.cost : raw?.cost
  const naira = Number.parseFloat(String(costValue))
  if (!Number.isFinite(naira) || naira < 0) {
    console.error('Fez cost: unexpected format')
    return null
  }

  // ETA is best-effort: a failure here falls back to the default, never fails the quote.
  let estimatedDays = DEFAULT_ETA_DAYS
  try {
    const etaRes = await fezPost('/delivery-time-estimate', {
      delivery_type: 'local',
      pick_up_state: opts.pickupState.toLowerCase(),
      drop_off_state: opts.deliveryState.toLowerCase(),
    })
    if (etaRes.ok) {
      const etaData = await etaRes.json()
      if (etaData?.status === 'Success') estimatedDays = parseEtaDays(etaData?.data?.eta)
    }
  } catch (err) {
    console.error('Fez ETA failed, using default:', err)
  }

  return {
    price_kobo: Math.round(naira * 100),
    estimated_delivery_days: estimatedDays,
  }
}
