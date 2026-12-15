'use client'

// Admin: settings of the delivery tool (order e-mails, review links,
// standard letters, paid offers, WhatsApp).
import Link from 'next/link'
import { useEffect, useState } from 'react'
import AdminHeader from '@/components/admin/AdminHeader'
import { api, box, btnDark, btnLight, h2, input, label, muted } from '@/components/admin/transfer/ui'
import { LANG_LABELS, LANGS, SESSION_TYPE_LABELS, SESSION_TYPES, type Lang, type SessionType } from '@/lib/transfer/config'
import { LETTERS } from '@/lib/transfer/i18n'
import { GOOGLE_REVIEW_ID, OFFER_IDS, type OfferId, type ReviewLink, type TransferSettings } from '@/lib/transfer/settings'

// French first: the letters are written in French, then translated.
const LETTER_LANGS: Lang[] = ['fr', ...LANGS.filter((l) => l !== 'fr')]
const chip = 'min-h-[38px] rounded-full px-3.5 text-[14px] font-medium transition-colors duration-150'
const chipOn = `${chip} bg-[rgb(17,17,19)] text-white`
const chipOff = `${chip} border border-[rgb(222,225,231)] bg-white text-[rgb(17,17,19)] hover:bg-[rgb(244,245,248)]`

const OFFER_TEXT: Record<OfferId, { title: string; help: string }> = {
  retouch: { title: 'Retouches', help: 'Lien de paiement Stripe pour commander des retouches.' },
  vault: { title: 'Coffre-fort', help: 'Lien de paiement pour garder la galerie en ligne plus longtemps.' },
  tip: { title: 'Pourboire', help: 'Lien de paiement Stripe avec montant libre.' },
  souvenir: { title: 'Souvenirs', help: 'Lien vers vos tirages ou objets souvenirs.' },
  activities: { title: 'Activités à Paris', help: 'Lien vers une sélection d’activités à faire à Paris.' },
  reopen: { title: 'Réouverture payante', help: 'Lien de paiement proposé au client quand sa galerie a expiré.' },
}

export default function TransferSettingsPage() {
  const [settings, setSettings] = useState<TransferSettings | null>(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [letterType, setLetterType] = useState<SessionType>('couple')
  const [letterLang, setLetterLang] = useState<Lang>('fr')
  const [mailOn, setMailOn] = useState(false)
  const [testNote, setTestNote] = useState('')

  useEffect(() => {
    api<TransferSettings & { mailEnabled?: boolean }>('/api/admin/transfer-settings')
      .then(({ mailEnabled, ...rest }) => {
        setSettings(rest)
        setMailOn(mailEnabled === true)
      })
      .catch((e: Error) => setMessage(e.message))
  }, [])

  const sendTest = async () => {
    setTestNote('Envoi…')
    try {
      const { result } = await api<{ result: 'sent' | 'off' | 'no_address' | 'failed' }>('/api/admin/transfer-settings/test', { method: 'POST' })
      setTestNote(
        {
          sent: "E-mail de test envoyé. S'il arrive dans les indésirables, ouvrez-le et cliquez sur « Non spam ».",
          off: "Les e-mails ne sont pas encore activés : il manque la clé du service d'envoi.",
          no_address: "Enregistrez d'abord votre adresse avec le bouton en bas de la page.",
          failed: "L'envoi a échoué. Vérifiez la clé et le domaine dans Resend.",
        }[result]
      )
    } catch (e) {
      setTestNote(e instanceof Error ? e.message : 'Erreur')
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!settings) return
    setBusy(true)
    try {
      const saved = await api<TransferSettings>('/api/admin/transfer-settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      })
      setSettings(saved)
      setMessage('Réglages enregistrés. Une offre sans lien valide (https://…) reste masquée.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erreur')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AdminHeader />
      <main className="mx-auto flex max-w-[860px] flex-col gap-5 px-6 py-8">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/admin/transfer" className="text-[14px] text-[rgb(107,114,128)] hover:text-[rgb(17,17,19)]">
            Toutes les livraisons
          </Link>
          <span className="text-[rgb(200,204,210)]">/</span>
          <h1 className="m-0 text-[24px] font-bold tracking-[-0.02em]">Réglages des livraisons</h1>
        </div>

        {!settings ? (
          <p className={muted}>{message || 'Chargement…'}</p>
        ) : (
          <form onSubmit={save} className="flex flex-col gap-5">
            <section className={`${box} flex flex-col gap-4`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className={h2}>E-mails de commande</h2>
                <span
                  className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ${
                    mailOn ? 'bg-[rgb(220,246,229)] text-[rgb(20,120,60)]' : 'bg-[rgb(244,245,248)] text-[rgb(107,114,128)]'
                  }`}
                >
                  {mailOn ? 'Activés' : 'Pas encore activés'}
                </span>
              </div>
              <p className={muted}>
                Vous recevez un e-mail à chaque commande (retouche, nouvelle date, pourboire), et un rappel la veille de chaque retouche à
                livrer. Le client reçoit sa confirmation, puis un e-mail quand ses photos retouchées sont livrées.
              </p>
              <label className={label}>
                Votre adresse pour être prévenu
                <input
                  className={input}
                  type="email"
                  autoComplete="email"
                  placeholder="vous@exemple.com"
                  maxLength={254}
                  value={settings.notifyEmail}
                  onChange={(e) => setSettings({ ...settings, notifyEmail: e.target.value })}
                />
              </label>
              <p className={muted}>
                Les e-mails partent de photos@sabshots.com. C&apos;est seulement une adresse d&apos;envoi, ce n&apos;est pas une boîte mail et
                personne ne la lit : quand un client répond, sa réponse arrive directement sur votre adresse ci-dessus.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className={btnLight} onClick={() => void sendTest()} disabled={!mailOn}>
                  Envoyer un e-mail de test
                </button>
                {testNote && <span className={muted}>{testNote}</span>}
              </div>
            </section>

            <section className={`${box} flex flex-col gap-4`}>
              <h2 className={h2}>Liens pour laisser un avis</h2>
              <p className={muted}>
                Chaque livraison indique où le client a réservé, et le bouton d’avis l’envoie sur la bonne page. Sans lien, le
                client est envoyé sur votre fiche Google.
              </p>
              {settings.reviewLinks.map((link, i) => {
                const setLink = (patch: Partial<ReviewLink>) =>
                  setSettings({
                    ...settings,
                    reviewLinks: settings.reviewLinks.map((l, j) => (j === i ? { ...l, ...patch } : l)),
                  })
                const isGoogle = link.id === GOOGLE_REVIEW_ID
                return (
                  <div key={link.id || i} className="grid grid-cols-1 gap-3 rounded-[14px] border border-[rgb(236,238,242)] p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] sm:items-end">
                    <label className={label}>
                      Nom (visible par vous seul)
                      <input className={input} maxLength={60} value={link.label} onChange={(e) => setLink({ label: e.target.value })} />
                    </label>
                    <label className={label}>
                      Lien de la page d’avis
                      <input className={input} type="url" placeholder="https://" value={link.url} onChange={(e) => setLink({ url: e.target.value })} />
                    </label>
                    {isGoogle ? (
                      <span className={`${muted} pb-3`}>Lien par défaut</span>
                    ) : (
                      <button
                        type="button"
                        className={btnLight}
                        onClick={() => setSettings({ ...settings, reviewLinks: settings.reviewLinks.filter((_, j) => j !== i) })}
                      >
                        Retirer
                      </button>
                    )}
                  </div>
                )
              })}
              <button
                type="button"
                className={`${btnLight} self-start`}
                onClick={() =>
                  setSettings({
                    ...settings,
                    reviewLinks: [...settings.reviewLinks, { id: `lien-${Date.now().toString(36)}`, label: 'Nouvelle plateforme', url: '' }],
                  })
                }
              >
                Ajouter une plateforme
              </button>
            </section>

            <section className={`${box} flex flex-col gap-4`}>
              <h2 className={h2}>Lettres standard</h2>
              <p className={muted}>
                Chaque type de séance a sa lettre, la même pour tous les clients. Elle s’affiche dans la langue du téléphone du client.
                « Bonjour Prénom, » et « À bientôt, Yassir » sont ajoutés automatiquement.
              </p>
              <div className="flex flex-wrap gap-2" role="group" aria-label="Type de séance">
                {SESSION_TYPES.map((t) => (
                  <button key={t} type="button" aria-pressed={letterType === t} onClick={() => setLetterType(t)} className={letterType === t ? chipOn : chipOff}>
                    {SESSION_TYPE_LABELS[t]}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Langue">
                {LETTER_LANGS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={letterLang === l}
                    onClick={() => setLetterLang(l)}
                    className={`min-h-[34px] rounded-[10px] px-3 text-[13px] font-medium transition-colors duration-150 ${
                      letterLang === l ? 'bg-[rgb(238,240,243)] text-[rgb(17,17,19)]' : 'text-[rgb(107,114,128)] hover:text-[rgb(17,17,19)]'
                    }`}
                  >
                    {LANG_LABELS[l]}
                  </button>
                ))}
              </div>
              {(() => {
                const custom = settings.letters[letterLang]?.[letterType]
                const setText = (text: string) => {
                  const byType = { ...(settings.letters[letterLang] ?? {}) }
                  if (text === LETTERS[letterLang][letterType]) delete byType[letterType]
                  else byType[letterType] = text
                  setSettings({ ...settings, letters: { ...settings.letters, [letterLang]: byType } })
                }
                return (
                  <>
                    <textarea
                      className={`${input} min-h-[220px] leading-[1.6]`}
                      aria-label={`Lettre ${SESSION_TYPE_LABELS[letterType]}, ${LANG_LABELS[letterLang]}`}
                      value={custom ?? LETTERS[letterLang][letterType]}
                      onChange={(e) => setText(e.target.value)}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className={muted}>{custom === undefined ? 'Texte d’origine.' : 'Texte modifié, enregistré avec les réglages.'}</p>
                      {custom !== undefined && (
                        <button type="button" className={btnLight} onClick={() => setText(LETTERS[letterLang][letterType])}>
                          Revenir au texte d’origine
                        </button>
                      )}
                    </div>
                  </>
                )
              })()}
            </section>

            <section className={`${box} flex flex-col gap-4`}>
              <h2 className={h2}>Offres proposées dans la galerie</h2>
              <p className={muted}>
                Collez un lien de paiement Stripe (Apple Pay et Google Pay y sont inclus) et le prix à afficher. Les prix ne
                sont visibles que dans les galeries privées.
              </p>
              {OFFER_IDS.map((id) => {
                const offer = settings.offers[id]
                const setOffer = (patch: Partial<typeof offer>) =>
                  setSettings({ ...settings, offers: { ...settings.offers, [id]: { ...offer, ...patch } } })
                return (
                  <div key={id} className="flex flex-col gap-3 rounded-[14px] border border-[rgb(236,238,242)] p-4">
                    <label className="flex items-center gap-2.5 text-[15px] font-semibold text-[rgb(17,17,19)]">
                      <input type="checkbox" checked={offer.enabled} onChange={(e) => setOffer({ enabled: e.target.checked })} className="h-4 w-4" />
                      {OFFER_TEXT[id].title}
                    </label>
                    <p className={muted}>{OFFER_TEXT[id].help}</p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_160px]">
                      <label className={label}>
                        Lien
                        <input className={input} type="url" placeholder="https://buy.stripe.com/…" value={offer.url} onChange={(e) => setOffer({ url: e.target.value })} />
                      </label>
                      <label className={label}>
                        Prix affiché
                        <input className={input} maxLength={40} placeholder="10 €" value={offer.price} onChange={(e) => setOffer({ price: e.target.value })} />
                      </label>
                    </div>
                  </div>
                )
              })}
            </section>

            <section className={`${box} flex flex-col gap-4`}>
              <h2 className={h2}>WhatsApp</h2>
              <label className={label}>
                Votre numéro, au format international sans le +
                <input className={input} inputMode="tel" value={settings.whatsapp} onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })} />
              </label>
            </section>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className={btnDark} disabled={busy}>
                {busy ? 'Enregistrement…' : 'Enregistrer les réglages'}
              </button>
              {message && <p className={muted}>{message}</p>}
            </div>
          </form>
        )}
      </main>
    </>
  )
}
