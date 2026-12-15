// Texts of the e-mails sent to clients after an order, in the six languages of
// the client page (same register: tú in Spanish, tu in Italian, Sie in German,
// você in Portuguese). Dates arrive already formatted: "long" with the weekday
// in sentences, "short" (day and month) in subjects.
import type { Lang } from './config'

export interface MailTexts {
  hello: (name: string) => string
  signoff: string
  reason: string
  openGallery: string
  paid: (price: string) => string
  confirmSubject: (n: number) => string
  confirmTitle: string
  confirmText: (n: number, date: string) => string
  readySubject: string
  readyText: (n: number) => string
  readyUntil: (date: string) => string
  readyCta: string
  extendSubject: (date: string) => string
  extendTitle: string
  extendText: (date: string) => string
}

const fr: MailTexts = {
  hello: (name) => (name ? `Bonjour ${name},` : 'Bonjour,'),
  signoff: 'À bientôt,',
  reason: 'Vous recevez cet e-mail parce que vous avez passé une commande sur votre galerie privée SabShots.',
  openGallery: 'Ouvrir ma galerie',
  paid: (price) => `Montant payé : ${price}`,
  confirmSubject: (n) => `Commande confirmée : retouche de ${n} photos`,
  confirmTitle: 'Votre commande est confirmée',
  confirmText: (n, date) =>
    `Merci pour votre confiance. Je retouche vos ${n} photos à la main, une par une. Elles arriveront dans votre galerie au plus tard le ${date}, et je vous écrirai dès qu'elles seront prêtes.`,
  readySubject: 'Vos photos retouchées sont prêtes',
  readyText: (n) => (n === 1 ? 'Votre photo retouchée vous attend dans votre galerie, en pleine qualité.' : `Vos ${n} photos retouchées vous attendent dans votre galerie, en pleine qualité.`),
  readyUntil: (date) => `Votre galerie reste ouverte jusqu'au ${date}. Pensez à télécharger vos photos avant cette date.`,
  readyCta: 'Voir mes photos retouchées',
  extendSubject: (date) => `Votre galerie est prolongée jusqu'au ${date}`,
  extendTitle: 'Votre galerie est prolongée',
  extendText: (date) => `Merci beaucoup. Vos photos restent disponibles jusqu'au ${date}, et votre lien ne change pas.`,
}

const en: MailTexts = {
  hello: (name) => (name ? `Hi ${name},` : 'Hi,'),
  signoff: 'See you soon,',
  reason: 'You are receiving this email because you placed an order on your private SabShots gallery.',
  openGallery: 'Open my gallery',
  paid: (price) => `Amount paid: ${price}`,
  confirmSubject: (n) => `Order confirmed: retouching of ${n} photos`,
  confirmTitle: 'Your order is confirmed',
  confirmText: (n, date) =>
    `Thank you for your trust. I retouch your ${n} photos by hand, one by one. They will arrive in your gallery by ${date} at the latest, and I will email you as soon as they are ready.`,
  readySubject: 'Your retouched photos are ready',
  readyText: (n) => (n === 1 ? 'Your retouched photo is waiting for you in your gallery, in full quality.' : `Your ${n} retouched photos are waiting for you in your gallery, in full quality.`),
  readyUntil: (date) => `Your gallery stays open until ${date}, so remember to download your photos before then.`,
  readyCta: 'See my retouched photos',
  extendSubject: (date) => `Your gallery is extended until ${date}`,
  extendTitle: 'Your gallery is extended',
  extendText: (date) => `Thank you so much. Your photos stay available until ${date}, and your link stays the same.`,
}

const es: MailTexts = {
  hello: (name) => (name ? `Hola, ${name}:` : 'Hola:'),
  signoff: 'Hasta pronto,',
  reason: 'Recibes este correo porque hiciste un pedido en tu galería privada de SabShots.',
  openGallery: 'Abrir mi galería',
  paid: (price) => `Importe pagado: ${price}`,
  confirmSubject: (n) => `Pedido confirmado: retoque de ${n} fotos`,
  confirmTitle: 'Tu pedido está confirmado',
  confirmText: (n, date) =>
    `Gracias por tu confianza. Retoco tus ${n} fotos a mano, una a una. Llegarán a tu galería como muy tarde el ${date}, y te escribiré en cuanto estén listas.`,
  readySubject: 'Tus fotos retocadas están listas',
  readyText: (n) => (n === 1 ? 'Tu foto retocada te espera en tu galería, en calidad completa.' : `Tus ${n} fotos retocadas te esperan en tu galería, en calidad completa.`),
  readyUntil: (date) => `Tu galería sigue abierta hasta el ${date}, así que acuérdate de descargar tus fotos antes.`,
  readyCta: 'Ver mis fotos retocadas',
  extendSubject: (date) => `Tu galería se ha ampliado hasta el ${date}`,
  extendTitle: 'Tu galería se ha ampliado',
  extendText: (date) => `Muchas gracias. Tus fotos siguen disponibles hasta el ${date}, y tu enlace no cambia.`,
}

const it: MailTexts = {
  hello: (name) => (name ? `Ciao ${name},` : 'Ciao,'),
  signoff: 'A presto,',
  reason: 'Ricevi questa email perché hai fatto un ordine nella tua galleria privata SabShots.',
  openGallery: 'Apri la mia galleria',
  paid: (price) => `Importo pagato: ${price}`,
  confirmSubject: (n) => `Ordine confermato: ritocco di ${n} foto`,
  confirmTitle: 'Il tuo ordine è confermato',
  confirmText: (n, date) =>
    `Grazie per la fiducia. Ritocco a mano le tue ${n} foto, una per una. Arriveranno nella tua galleria entro ${date}, e ti scriverò appena saranno pronte.`,
  readySubject: 'Le tue foto ritoccate sono pronte',
  readyText: (n) => (n === 1 ? 'La tua foto ritoccata ti aspetta nella tua galleria, in piena qualità.' : `Le tue ${n} foto ritoccate ti aspettano nella tua galleria, in piena qualità.`),
  readyUntil: (date) => `La tua galleria resta aperta fino a ${date}, quindi ricordati di scaricare le tue foto prima.`,
  readyCta: 'Vedi le mie foto ritoccate',
  extendSubject: (date) => `La tua galleria è prolungata fino al ${date}`,
  extendTitle: 'La tua galleria è prolungata',
  extendText: (date) => `Grazie mille. Le tue foto restano disponibili fino a ${date}, e il tuo link non cambia.`,
}

const de: MailTexts = {
  hello: (name) => (name ? `Hallo ${name},` : 'Hallo,'),
  signoff: 'Bis bald,',
  reason: 'Sie erhalten diese E-Mail, weil Sie in Ihrer privaten SabShots-Galerie eine Bestellung aufgegeben haben.',
  openGallery: 'Meine Galerie öffnen',
  paid: (price) => `Bezahlter Betrag: ${price}`,
  confirmSubject: (n) => `Bestellung bestätigt: Retusche von ${n} Fotos`,
  confirmTitle: 'Ihre Bestellung ist bestätigt',
  confirmText: (n, date) =>
    `Vielen Dank für Ihr Vertrauen. Ich retuschiere Ihre ${n} Fotos von Hand, eines nach dem anderen. Sie sind spätestens am ${date} in Ihrer Galerie, und ich schreibe Ihnen, sobald sie fertig sind.`,
  readySubject: 'Ihre retuschierten Fotos sind fertig',
  readyText: (n) => (n === 1 ? 'Ihr retuschiertes Foto wartet in voller Qualität in Ihrer Galerie auf Sie.' : `Ihre ${n} retuschierten Fotos warten in voller Qualität in Ihrer Galerie auf Sie.`),
  readyUntil: (date) => `Ihre Galerie bleibt bis ${date} geöffnet. Denken Sie daran, Ihre Fotos vorher herunterzuladen.`,
  readyCta: 'Meine retuschierten Fotos ansehen',
  extendSubject: (date) => `Ihre Galerie ist bis zum ${date} verlängert`,
  extendTitle: 'Ihre Galerie ist verlängert',
  extendText: (date) => `Vielen Dank. Ihre Fotos bleiben bis ${date} verfügbar, und Ihr Link bleibt derselbe.`,
}

const pt: MailTexts = {
  hello: (name) => (name ? `Olá, ${name},` : 'Olá,'),
  signoff: 'Até breve,',
  reason: 'Você recebeu este e-mail porque fez um pedido na sua galeria privada SabShots.',
  openGallery: 'Abrir minha galeria',
  paid: (price) => `Valor pago: ${price}`,
  confirmSubject: (n) => `Pedido confirmado: retoque de ${n} fotos`,
  confirmTitle: 'O seu pedido está confirmado',
  confirmText: (n, date) =>
    `Obrigado pela confiança. Eu retoco as suas ${n} fotos à mão, uma por uma. Elas chegam à sua galeria até ${date}, no máximo, e eu escrevo para você assim que estiverem prontas.`,
  readySubject: 'As suas fotos retocadas estão prontas',
  readyText: (n) => (n === 1 ? 'A sua foto retocada espera por você na sua galeria, em qualidade máxima.' : `As suas ${n} fotos retocadas esperam por você na sua galeria, em qualidade máxima.`),
  readyUntil: (date) => `A sua galeria fica aberta até ${date}. Lembre-se de baixar as suas fotos antes.`,
  readyCta: 'Ver minhas fotos retocadas',
  extendSubject: (date) => `A sua galeria foi prolongada até ${date}`,
  extendTitle: 'A sua galeria foi prolongada',
  extendText: (date) => `Muito obrigado. As suas fotos continuam disponíveis até ${date}, e o seu link continua o mesmo.`,
}

export const MAIL_TEXTS: Record<Lang, MailTexts> = { en, fr, es, it, de, pt }
