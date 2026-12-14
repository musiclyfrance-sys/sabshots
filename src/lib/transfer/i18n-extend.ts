// Texts of the paid extension (expired page, countdown, payment), in the six
// languages of the client page. Same register as i18n.ts: tú in Spanish, tu in
// Italian, Sie in German, você in Portuguese. Kept apart from the main
// dictionary because the Worker also needs them (names on the Stripe page).
import type { Lang } from './config'

export type TimeUnit = 'd' | 'h' | 'm' | 's'

export interface ExtendTexts {
  eyebrow: (date: string) => string
  headline: string
  lead: (photos: number) => string
  countdownLabel: string
  unit: (u: TimeUnit, n: number) => string
  reopenTitle: string
  reopenSub: string
  planName: (days: number) => string
  planUntil: (date: string) => string
  bestValue: string
  ctaReopen: (days: number, price: string) => string
  ctaExtend: (days: number, price: string) => string
  secure: string
  perks: [string, string, string]
  redirecting: string
  payError: string
  confirming: string
  confirmSlow: string
  successTitle: string
  successText: (date: string) => string
  successCta: string
  soonLeft: (left: string) => string
  extendLink: string
  extendTitle: string
  extendSub: (date: string) => string
  checkoutItem: (days: number) => string
  checkoutDescription: string
  checkoutNote: string
}

const plural = (forms: Record<TimeUnit, [string, string]>) => (u: TimeUnit, n: number) => forms[u][n === 1 ? 0 : 1]

const fr: ExtendTexts = {
  eyebrow: (date) => `Galerie expirée le ${date}`,
  headline: 'Vos photos sont encore là',
  lead: (n) =>
    n === 1
      ? "Votre photo est gardée encore quelques jours. Rouvrez votre galerie pour la télécharger avant qu'elle soit effacée pour toujours."
      : `Vos ${n} photos sont gardées encore quelques jours. Rouvrez votre galerie pour les télécharger avant qu'elles soient effacées pour toujours.`,
  countdownLabel: 'Effacement définitif dans',
  unit: plural({ d: ['jour', 'jours'], h: ['heure', 'heures'], m: ['minute', 'minutes'], s: ['seconde', 'secondes'] }),
  reopenTitle: 'Rouvrez votre galerie',
  reopenSub: 'Choisissez combien de temps vous souhaitez garder vos photos.',
  planName: (d) => `${d} jours`,
  planUntil: (date) => `Jusqu'au ${date}`,
  bestValue: 'Le plus avantageux',
  ctaReopen: (d, price) => `Rouvrir pour ${d} jours · ${price}`,
  ctaExtend: (d, price) => `Ajouter ${d} jours · ${price}`,
  secure: 'Paiement sécurisé par Stripe, par carte bancaire ou Apple Pay.',
  perks: ['Vous retrouvez toutes vos photos en pleine qualité.', 'Votre lien reste le même.', "C'est un paiement unique, sans abonnement."],
  redirecting: 'Ouverture du paiement sécurisé…',
  payError: "Le paiement n'a pas pu s'ouvrir. Réessayez dans un instant.",
  confirming: 'Confirmation de votre paiement…',
  confirmSlow:
    "Votre paiement est en cours de validation. Votre galerie se rouvrira toute seule dès qu'il sera confirmé, vous pouvez revenir sur ce lien dans quelques minutes.",
  successTitle: 'Votre galerie est prolongée',
  successText: (date) => `Vos photos sont disponibles jusqu'au ${date}. Merci beaucoup !`,
  successCta: 'Voir mes photos',
  soonLeft: (left) => `Encore ${left} pour télécharger`,
  extendLink: 'Prolonger',
  extendTitle: 'Gardez vos photos plus longtemps',
  extendSub: (date) => `Votre galerie est ouverte jusqu'au ${date}. Les jours choisis s'ajoutent à cette date.`,
  checkoutItem: (d) => `Galerie photo prolongée de ${d} jours`,
  checkoutDescription: 'SabShots, votre séance photo à Paris',
  checkoutNote: "Les jours s'ajoutent à votre galerie dès la fin du paiement.",
}

const en: ExtendTexts = {
  eyebrow: (date) => `Gallery expired on ${date}`,
  headline: 'Your photos are still here',
  lead: (n) =>
    n === 1
      ? 'Your photo is kept for a few more days. Reopen your gallery to download it before it is deleted for good.'
      : `Your ${n} photos are kept for a few more days. Reopen your gallery to download them before they are deleted for good.`,
  countdownLabel: 'Permanently deleted in',
  unit: plural({ d: ['day', 'days'], h: ['hour', 'hours'], m: ['minute', 'minutes'], s: ['second', 'seconds'] }),
  reopenTitle: 'Reopen your gallery',
  reopenSub: 'Choose how long you would like to keep your photos.',
  planName: (d) => `${d} days`,
  planUntil: (date) => `Until ${date}`,
  bestValue: 'Best value',
  ctaReopen: (d, price) => `Reopen for ${d} days · ${price}`,
  ctaExtend: (d, price) => `Add ${d} days · ${price}`,
  secure: 'Secure payment by Stripe, with a card or Apple Pay.',
  perks: ['You get every photo back in full quality.', 'Your link stays the same.', 'It is a one-time payment, with no subscription.'],
  redirecting: 'Opening secure payment…',
  payError: 'The payment page could not open. Please try again in a moment.',
  confirming: 'Confirming your payment…',
  confirmSlow:
    'Your payment is being validated. Your gallery will reopen on its own as soon as it is confirmed, so feel free to come back to this link in a few minutes.',
  successTitle: 'Your gallery has been extended',
  successText: (date) => `Your photos are available until ${date}. Thank you so much!`,
  successCta: 'See my photos',
  soonLeft: (left) => `${left} left to download`,
  extendLink: 'Extend',
  extendTitle: 'Keep your photos longer',
  extendSub: (date) => `Your gallery is open until ${date}. The days you choose are added to that date.`,
  checkoutItem: (d) => `Photo gallery extended by ${d} days`,
  checkoutDescription: 'SabShots, your photo session in Paris',
  checkoutNote: 'The days are added to your gallery as soon as the payment is complete.',
}

const es: ExtendTexts = {
  eyebrow: (date) => `Galería caducada el ${date}`,
  headline: 'Tus fotos siguen aquí',
  lead: (n) =>
    n === 1
      ? 'Tu foto se conserva unos días más. Reabre tu galería para descargarla antes de que se borre para siempre.'
      : `Tus ${n} fotos se conservan unos días más. Reabre tu galería para descargarlas antes de que se borren para siempre.`,
  countdownLabel: 'Se borrarán definitivamente en',
  unit: plural({ d: ['día', 'días'], h: ['hora', 'horas'], m: ['minuto', 'minutos'], s: ['segundo', 'segundos'] }),
  reopenTitle: 'Reabre tu galería',
  reopenSub: 'Elige cuánto tiempo quieres conservar tus fotos.',
  planName: (d) => `${d} días`,
  planUntil: (date) => `Hasta el ${date}`,
  bestValue: 'La más ventajosa',
  ctaReopen: (d, price) => `Reabrir por ${d} días · ${price}`,
  ctaExtend: (d, price) => `Añadir ${d} días · ${price}`,
  secure: 'Pago seguro con Stripe, con tarjeta o Apple Pay.',
  perks: ['Recuperas todas tus fotos en calidad completa.', 'Tu enlace sigue siendo el mismo.', 'Es un pago único, sin suscripción.'],
  redirecting: 'Abriendo el pago seguro…',
  payError: 'No se pudo abrir el pago. Inténtalo de nuevo en un momento.',
  confirming: 'Confirmando tu pago…',
  confirmSlow: 'Tu pago se está validando. Tu galería se reabrirá sola en cuanto se confirme, puedes volver a este enlace en unos minutos.',
  successTitle: 'Tu galería se ha ampliado',
  successText: (date) => `Tus fotos están disponibles hasta el ${date}. ¡Muchas gracias!`,
  successCta: 'Ver mis fotos',
  soonLeft: (left) => `Quedan ${left} para descargarlas`,
  extendLink: 'Ampliar',
  extendTitle: 'Conserva tus fotos más tiempo',
  extendSub: (date) => `Tu galería está abierta hasta el ${date}. Los días que elijas se suman a esa fecha.`,
  checkoutItem: (d) => `Galería de fotos ampliada ${d} días`,
  checkoutDescription: 'SabShots, tu sesión de fotos en París',
  checkoutNote: 'Los días se añaden a tu galería en cuanto termina el pago.',
}

const it: ExtendTexts = {
  eyebrow: (date) => `Galleria scaduta il ${date}`,
  headline: 'Le tue foto sono ancora qui',
  lead: (n) =>
    n === 1
      ? 'La tua foto viene conservata ancora per qualche giorno. Riapri la galleria per scaricarla prima che venga eliminata per sempre.'
      : `Le tue ${n} foto vengono conservate ancora per qualche giorno. Riapri la galleria per scaricarle prima che vengano eliminate per sempre.`,
  countdownLabel: 'Eliminazione definitiva tra',
  unit: plural({ d: ['giorno', 'giorni'], h: ['ora', 'ore'], m: ['minuto', 'minuti'], s: ['secondo', 'secondi'] }),
  reopenTitle: 'Riapri la tua galleria',
  reopenSub: 'Scegli per quanto tempo vuoi conservare le tue foto.',
  planName: (d) => `${d} giorni`,
  planUntil: (date) => `Fino al ${date}`,
  bestValue: 'Più conveniente',
  ctaReopen: (d, price) => `Riapri per ${d} giorni · ${price}`,
  ctaExtend: (d, price) => `Aggiungi ${d} giorni · ${price}`,
  secure: 'Pagamento sicuro con Stripe, con carta o Apple Pay.',
  perks: ['Ritrovi tutte le tue foto in piena qualità.', 'Il tuo link resta lo stesso.', 'È un pagamento unico, senza abbonamento.'],
  redirecting: 'Apertura del pagamento sicuro…',
  payError: 'Non è stato possibile aprire il pagamento. Riprova tra un momento.',
  confirming: 'Conferma del pagamento in corso…',
  confirmSlow:
    'Il tuo pagamento è in fase di convalida. La galleria si riaprirà da sola appena sarà confermato, puoi tornare su questo link tra qualche minuto.',
  successTitle: 'La tua galleria è stata prolungata',
  successText: (date) => `Le tue foto sono disponibili fino al ${date}. Grazie mille!`,
  successCta: 'Vedi le mie foto',
  soonLeft: (left) => `Ancora ${left} per scaricarle`,
  extendLink: 'Prolunga',
  extendTitle: 'Conserva le tue foto più a lungo',
  extendSub: (date) => `La tua galleria è aperta fino al ${date}. I giorni scelti si aggiungono a questa data.`,
  checkoutItem: (d) => `Galleria foto prolungata di ${d} giorni`,
  checkoutDescription: 'SabShots, il tuo servizio fotografico a Parigi',
  checkoutNote: 'I giorni vengono aggiunti alla tua galleria appena il pagamento è completato.',
}

const de: ExtendTexts = {
  eyebrow: (date) => `Galerie abgelaufen am ${date}`,
  headline: 'Ihre Fotos sind noch da',
  lead: (n) =>
    n === 1
      ? 'Ihr Foto wird noch einige Tage aufbewahrt. Öffnen Sie Ihre Galerie wieder, um es herunterzuladen, bevor es endgültig gelöscht wird.'
      : `Ihre ${n} Fotos werden noch einige Tage aufbewahrt. Öffnen Sie Ihre Galerie wieder, um sie herunterzuladen, bevor sie endgültig gelöscht werden.`,
  countdownLabel: 'Endgültig gelöscht in',
  unit: plural({ d: ['Tag', 'Tage'], h: ['Stunde', 'Stunden'], m: ['Minute', 'Minuten'], s: ['Sekunde', 'Sekunden'] }),
  reopenTitle: 'Galerie wieder öffnen',
  reopenSub: 'Wählen Sie, wie lange Sie Ihre Fotos behalten möchten.',
  planName: (d) => `${d} Tage`,
  planUntil: (date) => `Bis zum ${date}`,
  bestValue: 'Bester Preis pro Tag',
  ctaReopen: (d, price) => `Für ${d} Tage öffnen · ${price}`,
  ctaExtend: (d, price) => `${d} Tage hinzufügen · ${price}`,
  secure: 'Sichere Zahlung über Stripe, mit Karte oder Apple Pay.',
  perks: ['Sie erhalten alle Fotos in voller Qualität zurück.', 'Ihr Link bleibt derselbe.', 'Es ist eine einmalige Zahlung, ohne Abo.'],
  redirecting: 'Sichere Zahlung wird geöffnet…',
  payError: 'Die Zahlung konnte nicht geöffnet werden. Bitte versuchen Sie es gleich noch einmal.',
  confirming: 'Ihre Zahlung wird bestätigt…',
  confirmSlow:
    'Ihre Zahlung wird noch geprüft. Ihre Galerie öffnet sich automatisch, sobald sie bestätigt ist, Sie können diesen Link in ein paar Minuten erneut öffnen.',
  successTitle: 'Ihre Galerie wurde verlängert',
  successText: (date) => `Ihre Fotos sind bis zum ${date} verfügbar. Vielen Dank!`,
  successCta: 'Meine Fotos ansehen',
  soonLeft: (left) => `Noch ${left} zum Herunterladen`,
  extendLink: 'Verlängern',
  extendTitle: 'Fotos länger behalten',
  extendSub: (date) => `Ihre Galerie ist bis zum ${date} geöffnet. Die gewählten Tage kommen zu diesem Datum hinzu.`,
  checkoutItem: (d) => `Fotogalerie um ${d} Tage verlängert`,
  checkoutDescription: 'SabShots, Ihr Fotoshooting in Paris',
  checkoutNote: 'Die Tage werden Ihrer Galerie gleich nach der Zahlung hinzugefügt.',
}

const pt: ExtendTexts = {
  eyebrow: (date) => `Galeria expirada em ${date}`,
  headline: 'Suas fotos ainda estão aqui',
  lead: (n) =>
    n === 1
      ? 'Sua foto fica guardada por mais alguns dias. Reabra a sua galeria para baixá-la antes que seja apagada para sempre.'
      : `Suas ${n} fotos ficam guardadas por mais alguns dias. Reabra a sua galeria para baixá-las antes que sejam apagadas para sempre.`,
  countdownLabel: 'Apagadas definitivamente em',
  unit: plural({ d: ['dia', 'dias'], h: ['hora', 'horas'], m: ['minuto', 'minutos'], s: ['segundo', 'segundos'] }),
  reopenTitle: 'Reabra a sua galeria',
  reopenSub: 'Escolha por quanto tempo você quer guardar suas fotos.',
  planName: (d) => `${d} dias`,
  planUntil: (date) => `Até ${date}`,
  bestValue: 'Melhor custo-benefício',
  ctaReopen: (d, price) => `Reabrir por ${d} dias · ${price}`,
  ctaExtend: (d, price) => `Adicionar ${d} dias · ${price}`,
  secure: 'Pagamento seguro pela Stripe, com cartão ou Apple Pay.',
  perks: ['Você recupera todas as suas fotos em qualidade máxima.', 'O seu link continua o mesmo.', 'É um pagamento único, sem assinatura.'],
  redirecting: 'Abrindo o pagamento seguro…',
  payError: 'Não foi possível abrir o pagamento. Tente novamente em um instante.',
  confirming: 'Confirmando o seu pagamento…',
  confirmSlow:
    'Seu pagamento está sendo validado. Sua galeria vai reabrir sozinha assim que ele for confirmado, você pode voltar a este link em alguns minutos.',
  successTitle: 'Sua galeria foi prolongada',
  successText: (date) => `Suas fotos estão disponíveis até ${date}. Muito obrigado!`,
  successCta: 'Ver minhas fotos',
  soonLeft: (left) => `Faltam ${left} para baixar`,
  extendLink: 'Prolongar',
  extendTitle: 'Guarde suas fotos por mais tempo',
  extendSub: (date) => `Sua galeria está aberta até ${date}. Os dias escolhidos são somados a essa data.`,
  checkoutItem: (d) => `Galeria de fotos prolongada por ${d} dias`,
  checkoutDescription: 'SabShots, a sua sessão de fotos em Paris',
  checkoutNote: 'Os dias são adicionados à sua galeria assim que o pagamento é concluído.',
}

export const EXTEND_TEXTS: Record<Lang, ExtendTexts> = { en, fr, es, it, de, pt }

// 19 € in French, €19 in English. Cents only when there are some.
export function formatPrice(lang: Lang, cents: number): string {
  return new Intl.NumberFormat(lang, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

// "2 jours 14 heures", or "5 heures 12 minutes" on the last day.
export function formatLeft(t: ExtendTexts, ms: number): string {
  const total = Math.max(0, Math.floor(ms / 60000))
  const d = Math.floor(total / 1440)
  const h = Math.floor((total % 1440) / 60)
  const m = total % 60
  if (d > 0) return `${d} ${t.unit('d', d)} ${h} ${t.unit('h', h)}`
  if (h > 0) return `${h} ${t.unit('h', h)} ${m} ${t.unit('m', m)}`
  return `${m} ${t.unit('m', m)}`
}
