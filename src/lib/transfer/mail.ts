// E-mails of the delivery tool, sent through Resend (free plan: 100 e-mails a
// day, 3,000 a month) with plain fetch calls, like Stripe.
//
// - To Yassir (French): every paid order, and a reminder the day before a
//   retouching order is due. Address set in Admin > Livraisons > Réglages.
// - To the client (language of the page when paying): confirmation of a
//   retouching order or of new dates, then "your retouched photos are ready".
//
// Each e-mail is sent once: a column of the payment row is taken before
// sending (claimMail) and given back if sending fails, so the hourly run
// tries again. Each try has its own Idempotency-Key (Resend refuses a key
// reused with another content for 24 hours), and a network error is retried
// once right away with the same key, which Resend never sends twice.
//
// Deliverability: the sender domain is verified in Resend (DKIM signature of
// sabshots.com, return path on send.sabshots.com), the DMARC policy of the
// domain already rejects anything else. Plain text is always sent with the
// HTML, links only point to sabshots.com, and replies reach Yassir directly.
//
// Without RESEND_API_KEY nothing is sent and the pages do not promise e-mails.
import { DAY, isLang, parseItems, RETOUCH_DELIVERY_DAYS, retouchDueAt, safeFileName, type Lang, type TransferSession } from './config'
import { claimMail, countOrderPhotos, getOrder, getSession, listPhotos, mailQueue, releaseMail, type D1Like, type MailStep, type PaymentRow } from './db'
import { formatDate, formatDay } from './i18n'
import { formatPrice } from './i18n-extend'
import { MAIL_TEXTS } from './i18n-mail'
import { normalizeSettings, SETTINGS_KEY } from './settings'

export interface MailEnv {
  RESEND_API_KEY?: string
  MAIL_API_BASE?: string // local tests only (mock server); Resend otherwise
  MAIL_FROM?: string // to change the sender without a new version
  PUBLIC_ORIGIN?: string // links in the e-mails (local tests only)
}
interface Bindings extends MailEnv {
  TDB: D1Like
  DATA: { get(key: string): Promise<{ json(): Promise<unknown> } | null> }
}

const DEFAULT_FROM = 'Yassir · SabShots <photos@sabshots.com>'
const SITE = 'https://www.sabshots.com'

export function mailEnabled(env: MailEnv): boolean {
  return typeof env.RESEND_API_KEY === 'string' && /^re_[A-Za-z0-9_]{8,}$/.test(env.RESEND_API_KEY)
}

interface Mail {
  to: string
  subject: string
  html: string
  text: string
  replyTo?: string | null
  key: string // Idempotency-Key: the same e-mail is never sent twice
}

async function send(env: MailEnv, mail: Mail): Promise<void> {
  const body = JSON.stringify({
    from: env.MAIL_FROM || DEFAULT_FROM,
    to: [mail.to],
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
    ...(mail.replyTo ? { reply_to: [mail.replyTo] } : {}),
  })
  for (let attempt = 0; ; attempt++) {
    let res: Response | null = null
    try {
      res = await fetch(`${env.MAIL_API_BASE || 'https://api.resend.com'}/emails`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': mail.key.slice(0, 256) },
        body,
      })
    } catch (err) {
      if (attempt >= 1) throw err
    }
    if (res) {
      if (res.ok) return
      const detail = (await res.text().catch(() => '')).slice(0, 300)
      // The first try is still being handled by Resend: it will be sent.
      if (res.status === 409 && detail.includes('concurrent_idempotent_requests')) return
      if (res.status < 500 || attempt >= 1) throw new Error(`resend ${res.status}: ${detail}`)
    }
    await new Promise((r) => setTimeout(r, 1000))
  }
}

// ---------- layout ----------

type Block =
  | { p: string }
  | { small: string }
  | { rows: [string, string][] }
  | { list: string[] }
  | { button: { label: string; url: string } }

interface Letter {
  lang: string
  preheader: string
  title: string
  blocks: Block[]
  signoff?: string // followed by "Yassir"
  footer: string
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"

function blockHtml(b: Block): string {
  if ('p' in b) return `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#3a3a3c">${esc(b.p)}</p>`
  if ('small' in b) return `<p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#6e6e73">${esc(b.small)}</p>`
  if ('rows' in b) {
    const rows = b.rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:10px 12px 10px 0;border-top:1px solid #ededf0;font-size:14px;color:#6e6e73;vertical-align:top;width:42%">${esc(k)}</td>` +
          `<td style="padding:10px 0;border-top:1px solid #ededf0;font-size:15px;color:#1d1d1f;vertical-align:top;word-break:break-word">${esc(v)}</td></tr>`
      )
      .join('')
    return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;border-collapse:collapse">${rows}</table>`
  }
  if ('list' in b) {
    return `<div style="margin:0 0 20px;padding:14px 16px;background:#f5f5f7;border-radius:12px;font-size:13px;line-height:1.7;color:#3a3a3c;word-break:break-word">${b.list.map(esc).join('<br>')}</div>`
  }
  const { label, url } = b.button
  return (
    `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="border-radius:999px;background:#000000">` +
    `<a href="${esc(url)}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:999px">${esc(label)}</a>` +
    `</td></tr></table>`
  )
}

function blockText(b: Block): string {
  if ('p' in b) return b.p
  if ('small' in b) return b.small
  if ('rows' in b) return b.rows.map(([k, v]) => `${k} : ${v}`).join('\n')
  if ('list' in b) return b.list.join('\n')
  return `${b.button.label} : ${b.button.url}`
}

function render(l: Letter): { html: string; text: string } {
  const sign = l.signoff
    ? `<p style="margin:8px 0 0;font-size:16px;line-height:1.6;color:#3a3a3c">${esc(l.signoff)}<br><strong style="color:#1d1d1f">Yassir</strong></p>`
    : ''
  const html =
    `<!doctype html><html lang="${esc(l.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<meta name="color-scheme" content="light only"><title>${esc(l.title)}</title></head>` +
    `<body style="margin:0;padding:0;background:#f5f5f7;font-family:${FONT}">` +
    `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(l.preheader)}</div>` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f7"><tr><td align="center" style="padding:32px 16px">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">` +
    `<tr><td align="center" style="padding:0 0 20px;font-size:20px;font-weight:700;letter-spacing:-0.02em;color:#1d1d1f">SabShots</td></tr>` +
    `<tr><td style="background:#ffffff;border-radius:20px;padding:36px 32px">` +
    `<h1 style="margin:0 0 20px;font-size:26px;line-height:1.25;font-weight:600;letter-spacing:-0.01em;color:#1d1d1f">${esc(l.title)}</h1>` +
    l.blocks.map(blockHtml).join('') +
    sign +
    `</td></tr>` +
    `<tr><td align="center" style="padding:20px 12px 0;font-size:12px;line-height:1.6;color:#86868b">${esc(l.footer)}<br>` +
    `<a href="${SITE}" style="color:#86868b;text-decoration:underline">www.sabshots.com</a></td></tr>` +
    `</table></td></tr></table></body></html>`
  const text = [l.title, '', ...l.blocks.map(blockText).flatMap((t) => [t, '']), ...(l.signoff ? [l.signoff, 'Yassir', ''] : []), '---', l.footer, SITE].join('\n')
  return { html, text }
}

// ---------- dates and words ----------

const longDay = formatDay
const euros = (cents: number) => formatPrice('fr', cents)
const who = (s: TransferSession | null) => s?.client_name.trim() || 'un client'
const origin = (env: MailEnv) => (env.PUBLIC_ORIGIN || SITE).replace(/\/+$/, '')
const LANG_NAMES: Record<Lang, string> = { en: 'anglais', fr: 'français', es: 'espagnol', it: 'italien', de: 'allemand', pt: 'portugais' }
const ADMIN_FOOTER = 'E-mail automatique de votre outil de livraison SabShots.'

function retouchNames(row: PaymentRow, photos: { idx: number; name: string }[]): string[] {
  return parseItems(row.items).map((idx) => safeFileName(photos.find((p) => p.idx === idx)?.name, idx))
}

// ---------- e-mails to Yassir ----------

function orderMail(env: MailEnv, row: PaymentRow, session: TransferSession, names: string[], to: string): Mail {
  const price = euros(row.amount)
  const admin = `${origin(env)}/admin/transfer/${row.code}`
  const rows: [string, string][] = [['Client', session.client_name.trim() || 'Sans prénom']]
  let subject: string
  let title = 'Nouvelle commande'
  const blocks: Block[] = []
  if (row.kind === 'retouch') {
    subject = `Nouvelle commande : retouche de ${row.qty} photos pour ${who(session)}`
    rows.push(['Commande', `Retouche de ${row.qty} photos`], ['Montant', price], ['À livrer au plus tard', longDay('fr', retouchDueAt(row.paid_at ?? Date.now()))])
  } else if (row.kind === 'extend') {
    subject = `Nouvelle commande : prolongation de ${row.days} jours pour ${who(session)}`
    rows.push(['Commande', `Prolongation de ${row.days} jours`], ['Montant', price])
    if (session.expires_at) rows.push(['Nouvelle date de fin', longDay('fr', session.expires_at)])
  } else {
    subject = `Nouveau pourboire de ${price} (${who(session)})`
    title = 'Nouveau pourboire'
    rows.push(['Pourboire', price])
  }
  if (row.email) rows.push(['E-mail du client', row.email])
  if (row.lang && isLang(row.lang)) rows.push(['Langue', LANG_NAMES[row.lang]])
  blocks.push({ rows })
  if (row.kind === 'retouch') {
    blocks.push({ p: 'Photos à retoucher :' }, { list: names })
    blocks.push({
      p: 'Quand elles sont prêtes, déposez-les dans le bloc « Commandes » de la livraison, puis cliquez sur « Livrer au client ». Le client reçoit alors un e-mail.',
    })
  }
  if (session.status !== 'active') {
    blocks.push({ p: 'Attention : la galerie était déjà fermée au moment du paiement. Vérifiez la commande dans Stripe, un remboursement est peut-être nécessaire.' })
  }
  blocks.push({ button: { label: 'Ouvrir la livraison', url: admin } })
  if (row.email) blocks.push({ small: 'Répondez à cet e-mail pour écrire directement au client.' })
  const { html, text } = render({ lang: 'fr', preheader: `${rows.slice(1, 3).map((r) => r[1]).join(', ')}`, title, blocks, footer: ADMIN_FOOTER })
  return { to, subject, html, text, replyTo: row.email, key: `order/${row.id}` }
}

function reminderMail(env: MailEnv, row: PaymentRow, session: TransferSession, names: string[], to: string, now: number): Mail {
  const due = retouchDueAt(row.paid_at ?? now)
  const late = now > due
  const subject = late
    ? `En retard : retouche de ${row.qty} photos pour ${who(session)}`
    : `Rappel : retouche de ${row.qty} photos pour ${who(session)}, à livrer au plus tard le ${formatDate('fr', due)}`
  const lead = late
    ? `Retouche de ${row.qty} photos pour ${who(session)} : elle devait être livrée le ${longDay('fr', due)}, le client attend ses photos.`
    : `Retouche de ${row.qty} photos pour ${who(session)} : à livrer au plus tard le ${longDay('fr', due)}.`
  const { html, text } = render({
    lang: 'fr',
    preheader: lead,
    title: late ? 'Retouche en retard' : 'Retouche à livrer bientôt',
    blocks: [{ p: lead }, { p: 'Photos à retoucher :' }, { list: names }, { button: { label: 'Ouvrir la livraison', url: `${origin(env)}/admin/transfer/${row.code}` } }],
    footer: ADMIN_FOOTER,
  })
  return { to, subject, html, text, replyTo: row.email, key: `reminder/${row.id}` }
}

// ---------- e-mails to the client ----------

function clientLang(row: PaymentRow, session: TransferSession): Lang {
  return isLang(row.lang) ? row.lang : (session.lang ?? 'en')
}

function confirmMail(env: MailEnv, row: PaymentRow, session: TransferSession, replyTo: string): Mail | null {
  if (!row.email) return null
  const lang = clientLang(row, session)
  const t = MAIL_TEXTS[lang]
  const gallery = `${origin(env)}/transfer/${row.code}`
  let subject: string
  let title: string
  let lead: string
  if (row.kind === 'retouch') {
    subject = t.confirmSubject(row.qty)
    title = t.confirmTitle
    lead = t.confirmText(row.qty, longDay(lang, retouchDueAt(row.paid_at ?? Date.now())))
  } else if (row.kind === 'extend' && session.expires_at) {
    subject = t.extendSubject(formatDate(lang, session.expires_at))
    title = t.extendTitle
    lead = t.extendText(longDay(lang, session.expires_at))
  } else return null
  const { html, text } = render({
    lang,
    preheader: lead,
    title,
    blocks: [{ p: t.hello(session.client_name.trim()) }, { p: lead }, { button: { label: t.openGallery, url: gallery } }, { small: t.paid(formatPrice(lang, row.amount)) }],
    signoff: t.signoff,
    footer: t.reason,
  })
  return { to: row.email, subject, html, text, replyTo, key: `confirm/${row.id}` }
}

// count: retouched photos actually delivered (an order can be delivered in part).
function readyMail(env: MailEnv, row: PaymentRow, session: TransferSession, count: number, replyTo: string, key: string): Mail | null {
  if (!row.email || count < 1) return null
  const lang = clientLang(row, session)
  const t = MAIL_TEXTS[lang]
  const blocks: Block[] = [{ p: t.hello(session.client_name.trim()) }, { p: t.readyText(count) }]
  if (session.expires_at) blocks.push({ p: t.readyUntil(longDay(lang, session.expires_at)) })
  blocks.push({ button: { label: t.readyCta, url: `${origin(env)}/transfer/${row.code}` } })
  const { html, text } = render({ lang, preheader: t.readyText(count), title: t.readySubject, blocks, signoff: t.signoff, footer: t.reason })
  return { to: row.email, subject: t.readySubject, html, text, replyTo, key }
}

// ---------- sending ----------

async function settingsOf(env: Bindings) {
  return normalizeSettings(await (await env.DATA.get(SETTINGS_KEY))?.json())
}

// Sends one e-mail of an order, once.
async function sendOnce(env: Bindings, row: PaymentRow, step: MailStep, build: () => Mail | null): Promise<boolean> {
  const mail = build()
  if (!mail) return false
  const at = Date.now()
  if (!(await claimMail(env.TDB, row.id, step, at))) return false
  try {
    await send(env, { ...mail, key: `${mail.key}/${at}` })
    return true
  } catch (err) {
    await releaseMail(env.TDB, row.id, step)
    console.error('transfer: e-mail failed', step, row.id, err)
    return false
  }
}

// Hourly, and right after a payment: sends every e-mail still due.
export async function processMail(env: Bindings, now = Date.now()): Promise<number> {
  if (!mailEnabled(env)) return 0
  const { notifyEmail } = await settingsOf(env)
  let sent = 0
  for (const row of await mailQueue(env.TDB, now)) {
    try {
      const session = await getSession(env.TDB, row.code)
      if (!session) continue
      const recent = (row.paid_at ?? 0) > now - 2 * DAY
      const names = row.kind === 'retouch' ? retouchNames(row, await listPhotos(env.TDB, row.code)) : []
      if (recent && !row.notified_at && notifyEmail) {
        if (await sendOnce(env, row, 'notified_at', () => orderMail(env, row, session, names, notifyEmail))) sent++
      }
      if (recent && !row.confirmed_at && row.kind !== 'tip' && session.status === 'active') {
        if (await sendOnce(env, row, 'confirmed_at', () => confirmMail(env, row, session, notifyEmail))) sent++
      }
      if (row.kind === 'retouch' && row.delivered_at && !row.ready_mailed_at && session.status === 'active') {
        const count = await countOrderPhotos(env.TDB, row.code, row.id)
        if (await sendOnce(env, row, 'ready_mailed_at', () => readyMail(env, row, session, count, notifyEmail, `ready/${row.id}`))) sent++
      }
      if (row.kind === 'retouch' && !row.delivered_at && !row.reminded_at && notifyEmail && (row.paid_at ?? now) < now - (RETOUCH_DELIVERY_DAYS - 1) * DAY) {
        if (await sendOnce(env, row, 'reminded_at', () => reminderMail(env, row, session, names, notifyEmail, now))) sent++
      }
    } catch (err) {
      console.error('transfer: e-mails of an order failed', row.id, err)
    }
  }
  return sent
}

export type ReadyMailResult = 'sent' | 'no_email' | 'off' | 'failed'

// "Deliver" in the admin: tells the client right away. again = sent once more
// on Yassir's request ("Renvoyer l'e-mail").
export async function sendReadyMail(env: Bindings, code: string, id: string, again = false): Promise<ReadyMailResult> {
  if (!mailEnabled(env)) return 'off'
  const [row, session, { notifyEmail }, count] = await Promise.all([
    getOrder(env.TDB, code, id),
    getSession(env.TDB, code),
    settingsOf(env),
    countOrderPhotos(env.TDB, code, id),
  ])
  if (!row || !session || row.kind !== 'retouch' || !row.delivered_at) return 'failed'
  if (!row.email) return 'no_email'
  if (again) await releaseMail(env.TDB, id, 'ready_mailed_at')
  if (await sendOnce(env, row, 'ready_mailed_at', () => readyMail(env, row, session, count, notifyEmail, `ready/${id}`))) return 'sent'
  const after = await getOrder(env.TDB, code, id)
  return after?.ready_mailed_at ? 'sent' : 'failed'
}

// "Send a test e-mail" in the settings: checks the whole chain (key, domain, inbox).
export async function sendTestMail(env: Bindings): Promise<'sent' | 'off' | 'no_address' | 'failed'> {
  if (!mailEnabled(env)) return 'off'
  const { notifyEmail } = await settingsOf(env)
  if (!notifyEmail) return 'no_address'
  const { html, text } = render({
    lang: 'fr',
    preheader: 'Les e-mails de commande fonctionnent.',
    title: 'Les e-mails fonctionnent',
    blocks: [
      { p: 'Vous recevrez ici un e-mail à chaque commande (retouche, nouvelle date, pourboire), et un rappel la veille de chaque retouche à livrer.' },
      { p: 'Si ce message est arrivé dans les indésirables, ouvrez-le et cliquez sur « Non spam » : les suivants arriveront dans votre boîte de réception.' },
      { button: { label: 'Ouvrir les livraisons', url: `${origin(env)}/admin/transfer` } },
    ],
    footer: ADMIN_FOOTER,
  })
  try {
    await send(env, { to: notifyEmail, subject: 'Test : les e-mails de commande fonctionnent', html, text, key: `test/${Date.now()}` })
    return 'sent'
  } catch (err) {
    console.error('transfer: test e-mail failed', err)
    return 'failed'
  }
}
