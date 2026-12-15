// Texts of the payments (expired page, expiry block, add-ons, Stripe), in the six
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
  secure: string
  perks: [string, string, string]
  redirecting: string
  payError: string
  confirming: string
  confirmSlow: string
  successTitle: string
  successText: (date: string) => string
  successCta: string
  checkoutItem: (days: number) => string
  checkoutDescription: string
  checkoutNote: string
  // Expiry block of the open gallery
  galleryEyebrow: string
  availableTitle: (date: string) => string
  changeDate: string
  currentDate: string
  included: string
  plusDays: (days: number) => string
  today: string
  extendConfirmTitle: string
  extendConfirmText: (photos: number, date: string) => string
  payNow: (price: string) => string
  cancel: string
  // Add-ons
  addonsTitle: string
  retouchTitle: string
  retouchBadge: string
  retouchText: string
  retouchPrice: (unit: string, min: number) => string
  retouchSteps: [string, string, string]
  retouchCta: string
  retouchOrdered: (n: number) => string
  retouchOrderedText: (date: string, mail: boolean) => string
  retouchMore: string
  pickerTitle: string
  pickerLeft: (n: number) => string
  pickerCount: (n: number) => string
  pickerContinue: string
  ordered: string
  retouchConfirmTitle: string
  retouchConfirmText: (n: number, mail: boolean) => string
  retouchKeep: (date: string) => string
  total: string
  tipTitle: string
  tipText: string
  tipConfirmTitle: (price: string) => string
  tipConfirmText: string
  tipThanks: string
  successRetouchTitle: string
  successRetouchText: (n: number, date: string, mail: boolean) => string
  successTipTitle: string
  successTipText: string
  checkoutRetouch: string
  checkoutRetouchNote: (mail: boolean) => string
  checkoutTip: string
  checkoutTipNote: string
  confirmSlowOpen: string
  // Retouched photos delivered
  readyTitle: string
  readySub: (n: number) => string
  readyOpen: string
  readyDownload: string
  sectionRetouched: string
  sectionAll: string
  retouchedBadge: string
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
  checkoutItem: (d) => `Galerie photo prolongée de ${d} jours`,
  checkoutDescription: 'SabShots, votre séance photo à Paris',
  checkoutNote: "Les jours s'ajoutent à votre galerie dès la fin du paiement.",
  galleryEyebrow: 'Votre galerie',
  availableTitle: (date) => `Disponible jusqu'au ${date}`,
  changeDate: 'Besoin de plus de temps ? Choisissez une nouvelle date.',
  currentDate: 'Date actuelle',
  included: 'Inclus',
  plusDays: (d) => `+${d} jours`,
  today: "Aujourd'hui",
  extendConfirmTitle: 'Prolonger votre galerie',
  extendConfirmText: (n, date) =>
    n === 1
      ? `Votre photo reste disponible jusqu'au ${date}. Votre lien ne change pas.`
      : `Vos ${n} photos restent disponibles jusqu'au ${date}. Votre lien ne change pas.`,
  payNow: (price) => `Valider et payer ${price}`,
  cancel: 'Annuler',
  addonsTitle: 'Sublimez vos photos',
  retouchTitle: 'Retouche professionnelle',
  retouchBadge: 'Retouché à la main',
  retouchText: 'Je retouche à la main les photos que vous choisissez : la lumière, les couleurs et chaque petit détail, pour un rendu vraiment soigné.',
  retouchPrice: (unit, min) => `${unit} par photo, dès ${min} photos`,
  retouchSteps: ['Vous choisissez vos photos', 'Je les retouche à la main', 'Elles arrivent ici sous 3 jours'],
  retouchCta: 'Choisir mes photos',
  retouchOrdered: (n) => `${n} photos en cours de retouche`,
  retouchOrderedText: (date, mail) => `Elles arriveront dans cette galerie au plus tard le ${date}.${mail ? " Vous recevrez un e-mail dès qu'elles seront prêtes." : ''}`,
  retouchMore: "Ajouter d'autres photos",
  pickerTitle: 'Choisissez vos photos',
  pickerLeft: (n) => (n === 1 ? 'Encore 1 photo à choisir' : `Encore ${n} photos à choisir`),
  pickerCount: (n) => (n <= 1 ? `${n} photo` : `${n} photos`),
  pickerContinue: 'Continuer',
  ordered: 'Commandée',
  retouchConfirmTitle: 'Votre commande de retouche',
  retouchConfirmText: (n, mail) => `Je retouche vos ${n} photos à la main. Elles arrivent dans cette galerie sous 3 jours${mail ? ", et vous recevez un e-mail dès qu'elles sont prêtes" : ''}.`,
  retouchKeep: (date) => `Votre galerie reste ouverte au moins jusqu'au ${date}.`,
  total: 'Total',
  tipTitle: 'Laisser un pourboire',
  tipText: "Si votre séance vous a plu, un pourboire est une jolie façon de dire merci. Il n'est jamais attendu et toujours apprécié.",
  tipConfirmTitle: (price) => `Un pourboire de ${price}`,
  tipConfirmText: "Merci du fond du cœur. Il n'est jamais attendu, et il me fait toujours très plaisir.",
  tipThanks: 'Merci pour votre pourboire',
  successRetouchTitle: 'Commande confirmée',
  successRetouchText: (n, date, mail) => `Je m'occupe de vos ${n} photos. Elles arriveront dans cette galerie au plus tard le ${date}${mail ? ', et je vous préviendrai par e-mail' : ''}.`,
  successTipTitle: 'Merci infiniment',
  successTipText: 'Votre pourboire me touche beaucoup. Profitez bien de vos photos.',
  checkoutRetouch: 'Retouche professionnelle (par photo)',
  checkoutRetouchNote: (mail) => `Vos photos retouchées arrivent dans votre galerie sous 3 jours.${mail ? " Vous recevrez un e-mail à cette adresse dès qu'elles sont prêtes." : ''}`,
  checkoutTip: 'Pourboire pour Yassir',
  checkoutTipNote: 'Merci beaucoup pour votre pourboire.',
  confirmSlowOpen:
    "Votre paiement est en cours de validation. Il sera pris en compte tout seul dès qu'il sera confirmé, vous pouvez revenir sur ce lien dans quelques minutes.",
  readyTitle: 'Vos photos retouchées sont prêtes',
  readySub: (n) => (n === 1 ? 'Une photo retouchée à la main, en pleine qualité.' : `${n} photos retouchées à la main, en pleine qualité.`),
  readyOpen: 'Les voir',
  readyDownload: 'Télécharger',
  sectionRetouched: 'Photos retouchées',
  sectionAll: 'Photos de la séance',
  retouchedBadge: 'Retouchée',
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
  checkoutItem: (d) => `Photo gallery extended by ${d} days`,
  checkoutDescription: 'SabShots, your photo session in Paris',
  checkoutNote: 'The days are added to your gallery as soon as the payment is complete.',
  galleryEyebrow: 'Your gallery',
  availableTitle: (date) => `Available until ${date}`,
  changeDate: 'Need more time? Pick a new date.',
  currentDate: 'Current date',
  included: 'Included',
  plusDays: (d) => `+${d} days`,
  today: 'Today',
  extendConfirmTitle: 'Extend your gallery',
  extendConfirmText: (n, date) =>
    n === 1
      ? `Your photo stays available until ${date}. Your link stays the same.`
      : `Your ${n} photos stay available until ${date}. Your link stays the same.`,
  payNow: (price) => `Confirm and pay ${price}`,
  cancel: 'Cancel',
  addonsTitle: 'Make your photos shine',
  retouchTitle: 'Professional retouching',
  retouchBadge: 'Retouched by hand',
  retouchText: 'I retouch the photos you choose by hand: the light, the colours and every small detail, for a truly polished result.',
  retouchPrice: (unit, min) => `${unit} per photo, from ${min} photos`,
  retouchSteps: ['You choose your photos', 'I retouch them by hand', 'They arrive here within 3 days'],
  retouchCta: 'Choose my photos',
  retouchOrdered: (n) => `${n} photos being retouched`,
  retouchOrderedText: (date, mail) => `They will arrive in this gallery by ${date} at the latest.${mail ? ' You will get an email as soon as they are ready.' : ''}`,
  retouchMore: 'Add more photos',
  pickerTitle: 'Choose your photos',
  pickerLeft: (n) => (n === 1 ? '1 more photo to choose' : `${n} more photos to choose`),
  pickerCount: (n) => (n === 1 ? '1 photo' : `${n} photos`),
  pickerContinue: 'Continue',
  ordered: 'Ordered',
  retouchConfirmTitle: 'Your retouching order',
  retouchConfirmText: (n, mail) => `I retouch your ${n} photos by hand. They arrive in this gallery within 3 days${mail ? ', and you get an email as soon as they are ready' : ''}.`,
  retouchKeep: (date) => `Your gallery stays open at least until ${date}.`,
  total: 'Total',
  tipTitle: 'Leave a tip',
  tipText: 'If you enjoyed your session, a tip is a lovely way to say thank you. It is never expected and always appreciated.',
  tipConfirmTitle: (price) => `A ${price} tip`,
  tipConfirmText: 'Thank you from the bottom of my heart. It is never expected, and it always means a lot.',
  tipThanks: 'Thank you for your tip',
  successRetouchTitle: 'Order confirmed',
  successRetouchText: (n, date, mail) => `I am taking care of your ${n} photos. They will arrive in this gallery by ${date} at the latest${mail ? ', and I will let you know by email' : ''}.`,
  successTipTitle: 'Thank you so much',
  successTipText: 'Your tip really touches me. Enjoy your photos.',
  checkoutRetouch: 'Professional retouching (per photo)',
  checkoutRetouchNote: (mail) => `Your retouched photos arrive in your gallery within 3 days.${mail ? ' You will get an email at this address as soon as they are ready.' : ''}`,
  checkoutTip: 'Tip for Yassir',
  checkoutTipNote: 'Thank you so much for your tip.',
  confirmSlowOpen:
    "Your payment is being confirmed. It will be applied automatically as soon as it is confirmed, you can come back to this link in a few minutes.",
  readyTitle: 'Your retouched photos are ready',
  readySub: (n) => (n === 1 ? 'One photo retouched by hand, in full quality.' : `${n} photos retouched by hand, in full quality.`),
  readyOpen: 'View them',
  readyDownload: 'Download',
  sectionRetouched: 'Retouched photos',
  sectionAll: 'Session photos',
  retouchedBadge: 'Retouched',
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
  secure: 'Pago seguro con Stripe, con tarjeta o Apple Pay.',
  perks: ['Recuperas todas tus fotos en calidad completa.', 'Tu enlace sigue siendo el mismo.', 'Es un pago único, sin suscripción.'],
  redirecting: 'Abriendo el pago seguro…',
  payError: 'No se pudo abrir el pago. Inténtalo de nuevo en un momento.',
  confirming: 'Confirmando tu pago…',
  confirmSlow: 'Tu pago se está validando. Tu galería se reabrirá sola en cuanto se confirme, puedes volver a este enlace en unos minutos.',
  successTitle: 'Tu galería se ha ampliado',
  successText: (date) => `Tus fotos están disponibles hasta el ${date}. ¡Muchas gracias!`,
  successCta: 'Ver mis fotos',
  checkoutItem: (d) => `Galería de fotos ampliada ${d} días`,
  checkoutDescription: 'SabShots, tu sesión de fotos en París',
  checkoutNote: 'Los días se añaden a tu galería en cuanto termina el pago.',
  galleryEyebrow: 'Tu galería',
  availableTitle: (date) => `Disponible hasta el ${date}`,
  changeDate: '¿Necesitas más tiempo? Elige una nueva fecha.',
  currentDate: 'Fecha actual',
  included: 'Incluido',
  plusDays: (d) => `+${d} días`,
  today: 'Hoy',
  extendConfirmTitle: 'Amplía tu galería',
  extendConfirmText: (n, date) =>
    n === 1
      ? `Tu foto sigue disponible hasta el ${date}. Tu enlace no cambia.`
      : `Tus ${n} fotos siguen disponibles hasta el ${date}. Tu enlace no cambia.`,
  payNow: (price) => `Confirmar y pagar ${price}`,
  cancel: 'Cancelar',
  addonsTitle: 'Dale brillo a tus fotos',
  retouchTitle: 'Retoque profesional',
  retouchBadge: 'Retocado a mano',
  retouchText: 'Retoco a mano las fotos que elijas: la luz, los colores y cada pequeño detalle, para un resultado realmente cuidado.',
  retouchPrice: (unit, min) => `${unit} por foto, desde ${min} fotos`,
  retouchSteps: ['Eliges tus fotos', 'Las retoco a mano', 'Llegan aquí en 3 días como máximo'],
  retouchCta: 'Elegir mis fotos',
  retouchOrdered: (n) => `${n} fotos en retoque`,
  retouchOrderedText: (date, mail) => `Llegarán a esta galería como muy tarde el ${date}.${mail ? ' Recibirás un correo en cuanto estén listas.' : ''}`,
  retouchMore: 'Añadir más fotos',
  pickerTitle: 'Elige tus fotos',
  pickerLeft: (n) => (n === 1 ? 'Elige 1 foto más' : `Elige ${n} fotos más`),
  pickerCount: (n) => (n === 1 ? '1 foto' : `${n} fotos`),
  pickerContinue: 'Continuar',
  ordered: 'Pedida',
  retouchConfirmTitle: 'Tu pedido de retoque',
  retouchConfirmText: (n, mail) => `Retoco tus ${n} fotos a mano. Llegan a esta galería en 3 días como máximo${mail ? ', y recibes un correo en cuanto estén listas' : ''}.`,
  retouchKeep: (date) => `Tu galería sigue abierta al menos hasta el ${date}.`,
  total: 'Total',
  tipTitle: 'Dejar una propina',
  tipText: 'Si disfrutaste de tu sesión, una propina es una forma bonita de dar las gracias. Nunca se espera y siempre se agradece.',
  tipConfirmTitle: (price) => `Una propina de ${price}`,
  tipConfirmText: 'Gracias de corazón. Nunca se espera, y siempre me hace mucha ilusión.',
  tipThanks: 'Gracias por tu propina',
  successRetouchTitle: 'Pedido confirmado',
  successRetouchText: (n, date, mail) => `Me ocupo de tus ${n} fotos. Llegarán a esta galería como muy tarde el ${date}${mail ? ', y te avisaré por correo' : ''}.`,
  successTipTitle: 'Muchísimas gracias',
  successTipText: 'Tu propina me emociona de verdad. Disfruta de tus fotos.',
  checkoutRetouch: 'Retoque profesional (por foto)',
  checkoutRetouchNote: (mail) => `Tus fotos retocadas llegan a tu galería en 3 días como máximo.${mail ? ' Recibirás un correo en esta dirección en cuanto estén listas.' : ''}`,
  checkoutTip: 'Propina para Yassir',
  checkoutTipNote: 'Muchas gracias por tu propina.',
  confirmSlowOpen:
    "Tu pago se está validando. Se aplicará solo en cuanto se confirme, puedes volver a este enlace en unos minutos.",
  readyTitle: 'Tus fotos retocadas están listas',
  readySub: (n) => (n === 1 ? 'Una foto retocada a mano, en calidad completa.' : `${n} fotos retocadas a mano, en calidad completa.`),
  readyOpen: 'Verlas',
  readyDownload: 'Descargar',
  sectionRetouched: 'Fotos retocadas',
  sectionAll: 'Fotos de la sesión',
  retouchedBadge: 'Retocada',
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
  checkoutItem: (d) => `Galleria foto prolungata di ${d} giorni`,
  checkoutDescription: 'SabShots, il tuo servizio fotografico a Parigi',
  checkoutNote: 'I giorni vengono aggiunti alla tua galleria appena il pagamento è completato.',
  galleryEyebrow: 'La tua galleria',
  availableTitle: (date) => `Disponibile fino al ${date}`,
  changeDate: 'Ti serve più tempo? Scegli una nuova data.',
  currentDate: 'Data attuale',
  included: 'Incluso',
  plusDays: (d) => `+${d} giorni`,
  today: 'Oggi',
  extendConfirmTitle: 'Prolunga la tua galleria',
  extendConfirmText: (n, date) =>
    n === 1
      ? `La tua foto resta disponibile fino al ${date}. Il tuo link non cambia.`
      : `Le tue ${n} foto restano disponibili fino al ${date}. Il tuo link non cambia.`,
  payNow: (price) => `Conferma e paga ${price}`,
  cancel: 'Annulla',
  addonsTitle: 'Fai brillare le tue foto',
  retouchTitle: 'Ritocco professionale',
  retouchBadge: 'Ritoccate a mano',
  retouchText: 'Ritocco a mano le foto che scegli: la luce, i colori e ogni piccolo dettaglio, per un risultato davvero curato.',
  retouchPrice: (unit, min) => `${unit} a foto, da ${min} foto`,
  retouchSteps: ['Scegli le tue foto', 'Le ritocco a mano', 'Arrivano qui entro 3 giorni'],
  retouchCta: 'Scegli le mie foto',
  retouchOrdered: (n) => `${n} foto in ritocco`,
  retouchOrderedText: (date, mail) => `Arriveranno in questa galleria entro ${date}.${mail ? " Riceverai un'email appena saranno pronte." : ''}`,
  retouchMore: 'Aggiungi altre foto',
  pickerTitle: 'Scegli le tue foto',
  pickerLeft: (n) => (n === 1 ? 'Ancora 1 foto da scegliere' : `Ancora ${n} foto da scegliere`),
  pickerCount: (n) => (n === 1 ? '1 foto' : `${n} foto`),
  pickerContinue: 'Continua',
  ordered: 'Ordinata',
  retouchConfirmTitle: 'Il tuo ordine di ritocco',
  retouchConfirmText: (n, mail) => `Ritocco a mano le tue ${n} foto. Arrivano in questa galleria entro 3 giorni${mail ? ", e ricevi un'email appena sono pronte" : ''}.`,
  retouchKeep: (date) => `La tua galleria resta aperta almeno fino al ${date}.`,
  total: 'Totale',
  tipTitle: 'Lascia una mancia',
  tipText: 'Se la sessione ti è piaciuta, una mancia è un bel modo per dire grazie. Non è mai dovuta ed è sempre apprezzata.',
  tipConfirmTitle: (price) => `Una mancia di ${price}`,
  tipConfirmText: 'Grazie di cuore. Non è mai dovuta, e mi fa sempre tanto piacere.',
  tipThanks: 'Grazie per la tua mancia',
  successRetouchTitle: 'Ordine confermato',
  successRetouchText: (n, date, mail) => `Mi occupo delle tue ${n} foto. Arriveranno in questa galleria entro ${date}${mail ? ', e ti avviserò via email' : ''}.`,
  successTipTitle: 'Grazie infinite',
  successTipText: 'La tua mancia mi tocca davvero. Goditi le tue foto.',
  checkoutRetouch: 'Ritocco professionale (a foto)',
  checkoutRetouchNote: (mail) => `Le tue foto ritoccate arrivano nella tua galleria entro 3 giorni.${mail ? " Riceverai un'email a questo indirizzo appena saranno pronte." : ''}`,
  checkoutTip: 'Mancia per Yassir',
  checkoutTipNote: 'Grazie mille per la tua mancia.',
  confirmSlowOpen:
    "Il tuo pagamento è in fase di conferma. Verrà applicato da solo appena confermato, puoi tornare su questo link tra qualche minuto.",
  readyTitle: 'Le tue foto ritoccate sono pronte',
  readySub: (n) => (n === 1 ? 'Una foto ritoccata a mano, in piena qualità.' : `${n} foto ritoccate a mano, in piena qualità.`),
  readyOpen: 'Vederle',
  readyDownload: 'Scarica',
  sectionRetouched: 'Foto ritoccate',
  sectionAll: 'Foto della sessione',
  retouchedBadge: 'Ritoccata',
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
  checkoutItem: (d) => `Fotogalerie um ${d} Tage verlängert`,
  checkoutDescription: 'SabShots, Ihr Fotoshooting in Paris',
  checkoutNote: 'Die Tage werden Ihrer Galerie gleich nach der Zahlung hinzugefügt.',
  galleryEyebrow: 'Ihre Galerie',
  availableTitle: (date) => `Verfügbar bis zum ${date}`,
  changeDate: 'Brauchen Sie mehr Zeit? Wählen Sie ein neues Datum.',
  currentDate: 'Aktuelles Datum',
  included: 'Inklusive',
  plusDays: (d) => `+${d} Tage`,
  today: 'Heute',
  extendConfirmTitle: 'Galerie verlängern',
  extendConfirmText: (n, date) =>
    n === 1
      ? `Ihr Foto bleibt bis zum ${date} verfügbar. Ihr Link bleibt derselbe.`
      : `Ihre ${n} Fotos bleiben bis zum ${date} verfügbar. Ihr Link bleibt derselbe.`,
  payNow: (price) => `Bestätigen und ${price} zahlen`,
  cancel: 'Abbrechen',
  addonsTitle: 'Holen Sie mehr aus Ihren Fotos',
  retouchTitle: 'Professionelle Retusche',
  retouchBadge: 'Von Hand retuschiert',
  retouchText: 'Ich retuschiere die Fotos Ihrer Wahl von Hand: Licht, Farben und jedes kleine Detail, für ein wirklich sorgfältiges Ergebnis.',
  retouchPrice: (unit, min) => `${unit} pro Foto, ab ${min} Fotos`,
  retouchSteps: ['Sie wählen Ihre Fotos', 'Ich retuschiere sie von Hand', 'Sie sind innerhalb von 3 Tagen hier'],
  retouchCta: 'Meine Fotos auswählen',
  retouchOrdered: (n) => `${n} Fotos in Retusche`,
  retouchOrderedText: (date, mail) => `Sie sind spätestens am ${date} in dieser Galerie.${mail ? ' Sie erhalten eine E-Mail, sobald sie fertig sind.' : ''}`,
  retouchMore: 'Weitere Fotos hinzufügen',
  pickerTitle: 'Wählen Sie Ihre Fotos',
  pickerLeft: (n) => (n === 1 ? 'Noch 1 Foto auswählen' : `Noch ${n} Fotos auswählen`),
  pickerCount: (n) => (n === 1 ? '1 Foto' : `${n} Fotos`),
  pickerContinue: 'Weiter',
  ordered: 'Bestellt',
  retouchConfirmTitle: 'Ihre Retusche-Bestellung',
  retouchConfirmText: (n, mail) => `Ich retuschiere Ihre ${n} Fotos von Hand. Sie sind innerhalb von 3 Tagen in dieser Galerie${mail ? ', und Sie erhalten eine E-Mail, sobald sie fertig sind' : ''}.`,
  retouchKeep: (date) => `Ihre Galerie bleibt mindestens bis zum ${date} geöffnet.`,
  total: 'Gesamt',
  tipTitle: 'Trinkgeld geben',
  tipText: 'Wenn Ihnen Ihr Shooting gefallen hat, ist ein Trinkgeld eine schöne Art, Danke zu sagen. Es wird nie erwartet und immer geschätzt.',
  tipConfirmTitle: (price) => `Ein Trinkgeld von ${price}`,
  tipConfirmText: 'Von Herzen danke. Es wird nie erwartet und freut mich immer sehr.',
  tipThanks: 'Danke für Ihr Trinkgeld',
  successRetouchTitle: 'Bestellung bestätigt',
  successRetouchText: (n, date, mail) => `Ich kümmere mich um Ihre ${n} Fotos. Sie sind spätestens am ${date} in dieser Galerie${mail ? ', und ich gebe Ihnen per E-Mail Bescheid' : ''}.`,
  successTipTitle: 'Vielen herzlichen Dank',
  successTipText: 'Ihr Trinkgeld berührt mich sehr. Viel Freude mit Ihren Fotos.',
  checkoutRetouch: 'Professionelle Retusche (pro Foto)',
  checkoutRetouchNote: (mail) => `Ihre retuschierten Fotos sind innerhalb von 3 Tagen in Ihrer Galerie.${mail ? ' Sie erhalten eine E-Mail an diese Adresse, sobald sie fertig sind.' : ''}`,
  checkoutTip: 'Trinkgeld für Yassir',
  checkoutTipNote: 'Vielen Dank für Ihr Trinkgeld.',
  confirmSlowOpen:
    "Ihre Zahlung wird gerade bestätigt. Sie wird automatisch berücksichtigt, sobald sie bestätigt ist. Sie können in ein paar Minuten zu diesem Link zurückkehren.",
  readyTitle: 'Ihre retuschierten Fotos sind fertig',
  readySub: (n) => (n === 1 ? 'Ein von Hand retuschiertes Foto in voller Qualität.' : `${n} von Hand retuschierte Fotos in voller Qualität.`),
  readyOpen: 'Ansehen',
  readyDownload: 'Herunterladen',
  sectionRetouched: 'Retuschierte Fotos',
  sectionAll: 'Fotos des Shootings',
  retouchedBadge: 'Retuschiert',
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
  checkoutItem: (d) => `Galeria de fotos prolongada por ${d} dias`,
  checkoutDescription: 'SabShots, a sua sessão de fotos em Paris',
  checkoutNote: 'Os dias são adicionados à sua galeria assim que o pagamento é concluído.',
  galleryEyebrow: 'Sua galeria',
  availableTitle: (date) => `Disponível até ${date}`,
  changeDate: 'Precisa de mais tempo? Escolha uma nova data.',
  currentDate: 'Data atual',
  included: 'Incluído',
  plusDays: (d) => `+${d} dias`,
  today: 'Hoje',
  extendConfirmTitle: 'Prolongar sua galeria',
  extendConfirmText: (n, date) =>
    n === 1
      ? `Sua foto continua disponível até ${date}. Seu link continua o mesmo.`
      : `Suas ${n} fotos continuam disponíveis até ${date}. Seu link continua o mesmo.`,
  payNow: (price) => `Confirmar e pagar ${price}`,
  cancel: 'Cancelar',
  addonsTitle: 'Deixe suas fotos ainda mais lindas',
  retouchTitle: 'Retoque profissional',
  retouchBadge: 'Retocado à mão',
  retouchText: 'Eu retoco à mão as fotos que você escolher: a luz, as cores e cada pequeno detalhe, para um resultado realmente caprichado.',
  retouchPrice: (unit, min) => `${unit} por foto, a partir de ${min} fotos`,
  retouchSteps: ['Você escolhe suas fotos', 'Eu retoco à mão', 'Elas chegam aqui em até 3 dias'],
  retouchCta: 'Escolher minhas fotos',
  retouchOrdered: (n) => `${n} fotos em retoque`,
  retouchOrderedText: (date, mail) => `Elas chegam a esta galeria até ${date}, no máximo.${mail ? ' Você vai receber um e-mail assim que estiverem prontas.' : ''}`,
  retouchMore: 'Adicionar mais fotos',
  pickerTitle: 'Escolha suas fotos',
  pickerLeft: (n) => (n === 1 ? 'Falta escolher 1 foto' : `Faltam ${n} fotos para escolher`),
  pickerCount: (n) => (n === 1 ? '1 foto' : `${n} fotos`),
  pickerContinue: 'Continuar',
  ordered: 'Pedida',
  retouchConfirmTitle: 'Seu pedido de retoque',
  retouchConfirmText: (n, mail) => `Eu retoco as suas ${n} fotos à mão. Elas chegam a esta galeria em até 3 dias${mail ? ', e você recebe um e-mail assim que estiverem prontas' : ''}.`,
  retouchKeep: (date) => `Sua galeria fica aberta pelo menos até ${date}.`,
  total: 'Total',
  tipTitle: 'Deixar uma gorjeta',
  tipText: 'Se você gostou da sua sessão, uma gorjeta é um jeito lindo de agradecer. Ela nunca é esperada e sempre é apreciada.',
  tipConfirmTitle: (price) => `Uma gorjeta de ${price}`,
  tipConfirmText: 'Muito obrigado, de coração. Ela nunca é esperada, e sempre me deixa muito feliz.',
  tipThanks: 'Obrigado pela sua gorjeta',
  successRetouchTitle: 'Pedido confirmado',
  successRetouchText: (n, date, mail) => `Estou cuidando das suas ${n} fotos. Elas chegam a esta galeria até ${date}, no máximo${mail ? ', e eu aviso você por e-mail' : ''}.`,
  successTipTitle: 'Muito obrigado',
  successTipText: 'Sua gorjeta me emociona de verdade. Aproveite suas fotos.',
  checkoutRetouch: 'Retoque profissional (por foto)',
  checkoutRetouchNote: (mail) => `As suas fotos retocadas chegam à sua galeria em até 3 dias.${mail ? ' Você vai receber um e-mail neste endereço assim que estiverem prontas.' : ''}`,
  checkoutTip: 'Gorjeta para Yassir',
  checkoutTipNote: 'Muito obrigado pela sua gorjeta.',
  confirmSlowOpen:
    "Seu pagamento está sendo validado. Ele será aplicado automaticamente assim que for confirmado, você pode voltar a este link em alguns minutos.",
  readyTitle: 'As suas fotos retocadas estão prontas',
  readySub: (n) => (n === 1 ? 'Uma foto retocada à mão, em qualidade máxima.' : `${n} fotos retocadas à mão, em qualidade máxima.`),
  readyOpen: 'Ver agora',
  readyDownload: 'Baixar',
  sectionRetouched: 'Fotos retocadas',
  sectionAll: 'Fotos da sessão',
  retouchedBadge: 'Retocada',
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
