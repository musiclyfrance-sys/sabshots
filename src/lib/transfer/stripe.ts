// Paid extensions of a gallery through Stripe Checkout (Stripe's own payment
// page: card, Apple Pay...). Plain fetch calls, no SDK, so it runs in the Worker.
//
// Flow: the client picks 7, 14 or 30 days → POST /api/t/<code>/checkout creates
// a Checkout Session and a "pending" row → Stripe sends the client back to
// /transfer/<code>?paid=<session id> → the Worker asks Stripe whether it is
// paid and extends the gallery before the page renders. If the client closes
// the page right after paying, the hourly cron confirms it instead.
//
// The only secret is STRIPE_SECRET_KEY: a restricted key ("rk_live_...") with
// the Checkout Sessions permission, stored as a Cloudflare secret. Without it,
// payments are off and the page falls back to "ask Yassir on WhatsApp".
import { EXTEND_CURRENCY, isLang, planFor, type Lang } from './config'
import {
  addPendingPayment,
  applyPayment,
  expireStalePayments,
  getPayment,
  markPaymentExpired,
  pendingPayments,
  recentCheckouts,
  type D1Like,
  type PaymentRow,
} from './db'
import { EXTEND_TEXTS } from './i18n-extend'

export interface StripeEnv {
  STRIPE_SECRET_KEY?: string
  STRIPE_API_BASE?: string // local tests only (mock server); Stripe otherwise
}

export function paymentsEnabled(env: StripeEnv): boolean {
  return typeof env.STRIPE_SECRET_KEY === 'string' && /^(sk|rk)_(live|test)_/.test(env.STRIPE_SECRET_KEY)
}

// Stripe expects nested form fields: line_items[0][price_data][currency]=eur
function encode(params: Record<string, unknown>, prefix = '', out = new URLSearchParams()): URLSearchParams {
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    const name = prefix ? `${prefix}[${key}]` : key
    if (Array.isArray(value)) {
      value.forEach((v, i) => {
        if (v && typeof v === 'object') encode(v as Record<string, unknown>, `${name}[${i}]`, out)
        else out.append(`${name}[${i}]`, String(v))
      })
    } else if (typeof value === 'object') encode(value as Record<string, unknown>, name, out)
    else out.append(name, String(value))
  }
  return out
}

async function stripe<T>(env: StripeEnv, method: 'GET' | 'POST', path: string, params?: Record<string, unknown>, idempotencyKey?: string): Promise<T> {
  const base = env.STRIPE_API_BASE || 'https://api.stripe.com'
  const headers: Record<string, string> = { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` }
  if (method === 'POST') headers['Content-Type'] = 'application/x-www-form-urlencoded'
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey
  const res = await fetch(`${base}${path}`, { method, headers, body: method === 'POST' && params ? encode(params).toString() : undefined })
  const data = (await res.json().catch(() => ({}))) as T & { error?: { message?: string; type?: string } }
  if (!res.ok) throw new Error(`stripe ${res.status}: ${data.error?.type ?? ''} ${data.error?.message ?? ''}`.trim())
  return data
}

interface CheckoutSession {
  id: string
  url: string | null
  status: 'open' | 'complete' | 'expired'
  payment_status: 'paid' | 'unpaid' | 'no_payment_required'
  amount_total: number | null
  currency: string | null
  metadata: Record<string, string> | null
}

export type CheckoutResult = { url: string } | { error: 'invalid_plan' | 'closed' | 'too_many' | 'payments_off' }

// Creates the Stripe payment page for one plan and records it as pending.
export async function createCheckout(
  env: StripeEnv & { TDB: D1Like },
  input: { code: string; days: unknown; lang: unknown; origin: string; clientName: string; status: string; photoCount: number }
): Promise<CheckoutResult> {
  if (!paymentsEnabled(env)) return { error: 'payments_off' }
  const plan = planFor(input.days)
  if (!plan) return { error: 'invalid_plan' }
  // Only a gallery that is online, or expired but still kept, can be extended.
  if ((input.status !== 'active' && input.status !== 'grace') || input.photoCount === 0) return { error: 'closed' }
  if ((await recentCheckouts(env.TDB, input.code)) >= 12) return { error: 'too_many' }

  const lang: Lang = isLang(input.lang) ? input.lang : 'en'
  const t = EXTEND_TEXTS[lang]
  const back = `${input.origin}/transfer/${input.code}`
  const session = await stripe<CheckoutSession>(
    env,
    'POST',
    '/v1/checkout/sessions',
    {
      mode: 'payment',
      locale: lang,
      submit_type: 'pay',
      client_reference_id: input.code,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: EXTEND_CURRENCY,
            unit_amount: plan.amount,
            product_data: { name: t.checkoutItem(plan.days), description: t.checkoutDescription },
          },
        },
      ],
      metadata: { code: input.code, days: plan.days },
      payment_intent_data: {
        description: `SabShots, galerie ${input.code}${input.clientName ? ` (${input.clientName})` : ''}, +${plan.days} jours`,
        metadata: { code: input.code, days: plan.days },
      },
      custom_text: { submit: { message: t.checkoutNote } },
      success_url: `${back}?paid={CHECKOUT_SESSION_ID}`,
      cancel_url: back,
      // Stripe's minimum. The gallery is never erased while a payment page is open.
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    },
    crypto.randomUUID()
  )
  if (!session.url) throw new Error('stripe: no checkout url')
  await addPendingPayment(env.TDB, { id: session.id, code: input.code, days: plan.days, amount: plan.amount, currency: EXTEND_CURRENCY })
  return { url: session.url }
}

const SESSION_ID = /^cs_(live|test)_[A-Za-z0-9]{10,200}$/

// Asks Stripe about one pending payment and applies it when it is paid.
async function settle(env: StripeEnv & { TDB: D1Like }, row: PaymentRow): Promise<'paid' | 'pending' | 'expired'> {
  const s = await stripe<CheckoutSession>(env, 'GET', `/v1/checkout/sessions/${row.id}`)
  const paid =
    (s.payment_status === 'paid' || s.payment_status === 'no_payment_required') &&
    s.metadata?.code === row.code &&
    s.amount_total === row.amount &&
    (s.currency ?? '').toLowerCase() === row.currency
  if (paid) {
    await applyPayment(env.TDB, row.id)
    return 'paid'
  }
  if (s.status === 'expired') {
    await markPaymentExpired(env.TDB, row.id)
    return 'expired'
  }
  return 'pending'
}

// Return from the payment page: /transfer/<code>?paid=<session id>.
export async function confirmReturn(env: StripeEnv & { TDB: D1Like }, code: string, sessionId: string): Promise<void> {
  if (!paymentsEnabled(env) || !SESSION_ID.test(sessionId)) return
  const row = await getPayment(env.TDB, sessionId)
  if (!row || row.code !== code || row.status !== 'pending') return
  await settle(env, row)
}

// Hourly: confirms payments whose client did not come back to the page.
export async function reconcilePayments(env: StripeEnv & { TDB: D1Like }): Promise<number> {
  if (!paymentsEnabled(env)) return 0
  let applied = 0
  for (const row of await pendingPayments(env.TDB)) {
    try {
      if ((await settle(env, row)) === 'paid') applied++
    } catch (err) {
      console.error('transfer: payment check failed', row.id, err)
    }
  }
  await expireStalePayments(env.TDB)
  return applied
}
