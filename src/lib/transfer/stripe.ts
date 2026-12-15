// Payments of the delivery page through Stripe Checkout (Stripe's own payment
// page: card, Apple Pay...). Plain fetch calls, no SDK, so it runs in the Worker.
//
// Three kinds of orders: extra days (7, 14 or 30), retouching of photos the
// client picks, and tips. Same flow for all of them:
// the client confirms → POST /api/t/<code>/checkout creates
// a Checkout Session and a "pending" row → Stripe sends the client back to
// /transfer/<code>?paid=<session id> → the Worker asks Stripe whether it is
// paid and applies the order before the page renders. If the client closes
// the page right after paying, the hourly cron confirms it instead.
//
// The only secret is STRIPE_SECRET_KEY: a restricted key ("rk_live_...") with
// the Checkout Sessions permission, stored as a Cloudflare secret. Without it,
// payments are off and the page falls back to "ask Yassir on WhatsApp".
import {
  EXTEND_CURRENCY,
  isLang,
  planFor,
  RETOUCH_KEEP_DAYS,
  RETOUCH_MIN,
  RETOUCH_UNIT,
  TIP_AMOUNTS,
  type Lang,
  type PaymentKind,
} from './config'
import {
  addPendingPayment,
  applyPayment,
  expireStalePayments,
  getPayment,
  listPhotos,
  markPaymentExpired,
  paidOrders,
  pendingPayments,
  recentCheckouts,
  type D1Like,
  type PaymentRow,
} from './db'
import { EXTEND_TEXTS, type ExtendTexts } from './i18n-extend'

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
  customer_details?: { email?: string | null } | null // e-mail typed on the Stripe page
}

export type CheckoutResult =
  | { url: string }
  | { error: 'invalid_plan' | 'invalid_order' | 'closed' | 'too_many' | 'payments_off' }

export interface CheckoutInput {
  code: string
  kind: unknown // 'extend' (default), 'retouch' or 'tip'
  days?: unknown // extend
  items?: unknown // retouch: photo numbers
  amount?: unknown // tip, in cents
  lang: unknown
  origin: string
  clientName: string
  status: string // effective status of the gallery
  photoCount: number
  mail: boolean // e-mails are on: the Stripe page can promise one
}

interface Order {
  kind: PaymentKind
  days: number
  qty: number
  items: string | null
  unit: number
  quantity: number
  name: string
  note: string
  label: string // shown to Yassir in Stripe
}

// Checks what the client asks for against the gallery and builds the order.
// Prices always come from config.ts, never from the browser.
async function buildOrder(db: D1Like, input: CheckoutInput, t: ExtendTexts): Promise<Order | CheckoutResult> {
  const kind = input.kind ?? 'extend'
  if (kind === 'extend') {
    const plan = planFor(input.days)
    if (!plan) return { error: 'invalid_plan' }
    // While the gallery is open, only plans longer than the one already
    // bought are offered. Once expired, every plan reopens it.
    if (input.status === 'active' && plan.days <= (await paidOrders(db, input.code)).maxExtendDays) return { error: 'invalid_plan' }
    return {
      kind,
      days: plan.days,
      qty: 0,
      items: null,
      unit: plan.amount,
      quantity: 1,
      name: t.checkoutItem(plan.days),
      note: t.checkoutNote,
      label: `+${plan.days} jours`,
    }
  }
  // Add-ons are only sold while the photos are online.
  if (input.status !== 'active') return { error: 'closed' }
  if (kind === 'tip') {
    const amount = TIP_AMOUNTS.find((a) => a === input.amount)
    if (!amount) return { error: 'invalid_order' }
    return { kind, days: 0, qty: 0, items: null, unit: amount, quantity: 1, name: t.checkoutTip, note: t.checkoutTipNote, label: 'pourboire' }
  }
  if (kind === 'retouch') {
    if (!Array.isArray(input.items) || input.items.length > 2000) return { error: 'invalid_order' }
    const wanted = [...new Set(input.items)].filter((n): n is number => Number.isInteger(n))
    if (wanted.length !== input.items.length || wanted.length < RETOUCH_MIN) return { error: 'invalid_order' }
    const [photos, paid] = await Promise.all([listPhotos(db, input.code), paidOrders(db, input.code)])
    // Retouched photos already delivered cannot be ordered again.
    const exists = new Set(photos.filter((p) => !p.order_id).map((p) => p.idx))
    const done = new Set(paid.retouched)
    if (wanted.some((idx) => !exists.has(idx) || done.has(idx))) return { error: 'invalid_order' }
    wanted.sort((a, b) => a - b)
    return {
      kind,
      days: RETOUCH_KEEP_DAYS,
      qty: wanted.length,
      items: JSON.stringify(wanted),
      unit: RETOUCH_UNIT,
      quantity: wanted.length,
      name: t.checkoutRetouch,
      note: t.checkoutRetouchNote(input.mail),
      label: `retouche de ${wanted.length} photos`,
    }
  }
  return { error: 'invalid_order' }
}

// Creates the Stripe payment page of an order and records it as pending.
export async function createCheckout(env: StripeEnv & { TDB: D1Like }, input: CheckoutInput): Promise<CheckoutResult> {
  if (!paymentsEnabled(env)) return { error: 'payments_off' }
  // Only a gallery that is online, or expired but still kept, can be paid for.
  if ((input.status !== 'active' && input.status !== 'grace') || input.photoCount === 0) return { error: 'closed' }
  const lang: Lang = isLang(input.lang) ? input.lang : 'en'
  const t = EXTEND_TEXTS[lang]
  const order = await buildOrder(env.TDB, input, t)
  if ('error' in order || 'url' in order) return order
  if ((await recentCheckouts(env.TDB, input.code)) >= 12) return { error: 'too_many' }

  const back = `${input.origin}/transfer/${input.code}`
  const meta = { code: input.code, kind: order.kind, days: order.days, qty: order.qty }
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
          quantity: order.quantity,
          price_data: {
            currency: EXTEND_CURRENCY,
            unit_amount: order.unit,
            product_data: { name: order.name, description: t.checkoutDescription },
          },
        },
      ],
      metadata: meta,
      payment_intent_data: {
        description: `SabShots, galerie ${input.code}${input.clientName ? ` (${input.clientName})` : ''}, ${order.label}`,
        metadata: meta,
      },
      custom_text: { submit: { message: order.note } },
      success_url: `${back}?paid={CHECKOUT_SESSION_ID}`,
      cancel_url: back,
      // Stripe's minimum. The gallery is never erased while a payment page is open.
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    },
    crypto.randomUUID()
  )
  if (!session.url) throw new Error('stripe: no checkout url')
  await addPendingPayment(env.TDB, {
    id: session.id,
    code: input.code,
    kind: order.kind,
    days: order.days,
    qty: order.qty,
    items: order.items,
    amount: order.unit * order.quantity,
    currency: EXTEND_CURRENCY,
    lang,
  })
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
    await applyPayment(env.TDB, row.id, s.customer_details?.email ?? null)
    return 'paid'
  }
  if (s.status === 'expired') {
    await markPaymentExpired(env.TDB, row.id)
    return 'expired'
  }
  return 'pending'
}

// Return from the payment page: /transfer/<code>?paid=<session id>.
// Returns true when the payment was confirmed now (the e-mails follow).
export async function confirmReturn(env: StripeEnv & { TDB: D1Like }, code: string, sessionId: string): Promise<boolean> {
  if (!paymentsEnabled(env) || !SESSION_ID.test(sessionId)) return false
  const row = await getPayment(env.TDB, sessionId)
  if (!row || row.code !== code || row.status !== 'pending') return false
  return (await settle(env, row)) === 'paid'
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
