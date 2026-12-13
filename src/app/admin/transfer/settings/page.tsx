'use client'

// Admin: settings of the delivery tool (review links, paid offers, WhatsApp).
import Link from 'next/link'
import { useEffect, useState } from 'react'
import AdminHeader from '@/components/admin/AdminHeader'
import { api, box, btnDark, btnLight, h2, input, label, muted } from '@/components/admin/transfer/ui'
import { GOOGLE_REVIEW_ID, OFFER_IDS, type OfferId, type ReviewLink, type TransferSettings } from '@/lib/transfer/settings'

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

  useEffect(() => {
    api<TransferSettings>('/api/admin/transfer-settings')
      .then(setSettings)
      .catch((e: Error) => setMessage(e.message))
  }, [])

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
