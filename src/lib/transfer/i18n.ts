// Texts of the client delivery page, the personal letters and the WhatsApp
// message, in the 6 supported languages. Writing rules of the project apply:
// complete sentences and no em dash.
import type { Lang, SessionType } from './config'
import type { OfferId, ReviewPlatform } from './settings'

export interface Dict {
  pageTitle: string
  metaDescription: string
  heroTitle: string
  availableUntil: (date: string) => string
  photoCount: (n: number) => string
  letterTitle: string
  letterOpen: string
  letterClose: string
  downloadAll: string
  saveToPhotos: string
  downloadSub: (count: number, size: string) => string
  downloadSubPhone: (count: number) => string
  iosHint: string
  iosAction: string
  helpLink: string
  zipPart: (i: number, n: number) => string
  zipDetail: (count: number, size: string) => string
  saveBatch: (from: number, to: number) => string
  preparing: (done: number, total: number) => string
  saveNow: string
  saved: string
  retry: string
  zipInstead: string
  photosInstead: string
  download: string
  save: string
  galleryTitle: string
  galleryOpen: string
  gallerySub: string
  selectAll: string
  selectNone: string
  selectPhoto: (name: string) => string
  downloadAllShort: string
  downloadSelected: (n: number) => string
  saveStep: (i: number, n: number) => string
  close: string
  previous: string
  next: string
  reviewTitle: string
  reviewText: string
  reviewButton: Record<ReviewPlatform, string>
  doneTitle: string
  doneText: string
  later: string
  offersTitle: string
  offers: Record<OfferId, { title: string; text: string; cta: string }>
  contact: string
  expiredTitle: string
  expiredText: (date: string) => string
  reopenAsk: string
  deletedTitle: string
  deletedText: string
  draftTitle: string
  draftText: string
  footerHome: string
  footerSessions: string
  footerBlog: string
  footerShare: string
  shareText: string
  linkCopied: string
  language: string
}

const en: Dict = {
  pageTitle: 'Your photos | SabShots',
  metaDescription: 'Your private gallery from your photo session in Paris.',
  photoCount: (n) => (n === 1 ? '1 photo' : `${n} photos`),
  downloadSub: (count, size) => `${count === 1 ? '1 photo' : `${count} photos`} in original quality, ${size}.`,
  downloadSubPhone: (count) => `${count === 1 ? '1 photo' : `${count} photos`} in original quality, straight into your gallery.`,
  iosHint: 'Tap Download, then choose',
  iosAction: 'Save Images',
  helpLink: 'Any trouble? Message me',
  letterOpen: 'Open the letter',
  letterClose: 'Close the letter',
  galleryOpen: 'See the photos',
  gallerySub: 'Browse them and pick your favourites.',
  selectAll: 'Select all',
  selectNone: 'Deselect all',
  selectPhoto: (name) => `Select ${name}`,
  downloadAllShort: 'Download all',
  downloadSelected: (n) => `Download (${n})`,
  saveStep: (i, n) => (n > 1 ? `Save (${i}/${n})` : 'Save'),
  reviewButton: {
    google: 'Leave a review on Google',
    gyg: 'Leave a review on GetYourGuide',
    airbnb: 'Leave a review on Airbnb',
    tripadvisor: 'Leave a review on Tripadvisor',
    other: 'Leave a review',
  },
  doneTitle: 'Your photos are saved',
  doneText: 'If you enjoyed the session, a quick review would help me a lot.',
  later: 'Maybe later',
  footerHome: 'Visit SabShots',
  footerSessions: 'Photo sessions',
  footerBlog: 'Blog',
  footerShare: 'Recommend me to a friend',
  shareText: 'The photographer who took our photos in Paris:',
  linkCopied: 'Link copied',
  heroTitle: 'Your photos are ready 🎉',
  availableUntil: (date) => `Available until ${date}`,
  letterTitle: 'A note from Yassir',
  galleryTitle: 'Your photos',
  downloadAll: 'Download all photos',
  zipPart: (i, n) => (n > 1 ? `File ${i} of ${n}` : 'All your photos'),
  zipDetail: (count, size) => `${count} photos, ${size}`,
  saveToPhotos: 'Save to my Photos',
  saveBatch: (from, to) => (from === to ? `Photo ${from}` : `Photos ${from} to ${to}`),
  preparing: (done, total) => `Preparing ${done} of ${total}`,
  saveNow: 'Save',
  saved: 'Done',
  retry: 'Try again',
  zipInstead: 'Download ZIP files instead',
  photosInstead: 'Save straight to my Photos instead',
  download: 'Download',
  save: 'Save',
  close: 'Close',
  previous: 'Previous photo',
  next: 'Next photo',
  reviewTitle: 'Did you enjoy your session?',
  reviewText: 'A review only takes a minute, and it helps other travellers find me. Thank you so much for your support.',
  offersTitle: 'To make the most of your photos',
  offers: {
    retouch: {
      title: 'Professional retouching',
      text: 'Choose your favourite photos and I will retouch them by hand for an even more polished result.',
      cta: 'Order retouching',
    },
    vault: {
      title: 'Keep your gallery online',
      text: 'Your photos stay safe online for longer, so you can come back to them whenever you want.',
      cta: 'Keep my gallery',
    },
    tip: {
      title: 'Leave a tip',
      text: 'If you loved your session, a tip is a lovely way to say thank you. It is never expected and always appreciated.',
      cta: 'Leave a tip',
    },
    souvenir: {
      title: 'A souvenir of Paris',
      text: 'Turn your favourite photos into a keepsake and bring a piece of Paris home with you.',
      cta: 'See the souvenirs',
    },
    activities: {
      title: 'Continue your trip in Paris',
      text: 'Here is my selection of activities to enjoy the rest of your stay in the city.',
      cta: 'See the activities',
    },
    reopen: {
      title: 'Reopen my gallery',
      text: 'Get seven more days to download all your photos.',
      cta: 'Reopen my gallery',
    },
  },
  contact: 'Message Yassir on WhatsApp',
  expiredTitle: 'Your gallery has expired',
  expiredText: (date) => `Your photos are still kept until ${date}, then they will be deleted for good. You can reopen your gallery before that date.`,
  reopenAsk: 'Ask Yassir to reopen it',
  deletedTitle: 'This gallery is no longer available',
  deletedText: 'To protect your privacy, photos are deleted a few days after delivery. Write to Yassir if you need help.',
  draftTitle: 'Your photos are almost ready',
  draftText: 'Yassir is preparing your gallery. You will receive a message as soon as it is ready.',
  language: 'Language',
}

const fr: Dict = {
  pageTitle: 'Vos photos | SabShots',
  metaDescription: 'Votre galerie privée de votre séance photo à Paris.',
  photoCount: (n) => (n === 1 ? '1 photo' : `${n} photos`),
  downloadSub: (count, size) => `${count === 1 ? '1 photo' : `${count} photos`} en qualité originale, ${size}.`,
  downloadSubPhone: (count) => `${count === 1 ? '1 photo' : `${count} photos`} en qualité originale, directement dans votre galerie.`,
  iosHint: 'Touchez Télécharger, puis choisissez',
  iosAction: 'Enregistrer les images',
  helpLink: 'Un souci ? Écrivez-moi',
  letterOpen: 'Ouvrir la lettre',
  letterClose: 'Refermer la lettre',
  galleryOpen: 'Voir les photos',
  gallerySub: 'Parcourez-les et choisissez vos préférées.',
  selectAll: 'Tout sélectionner',
  selectNone: 'Tout désélectionner',
  selectPhoto: (name) => `Sélectionner ${name}`,
  downloadAllShort: 'Tout télécharger',
  downloadSelected: (n) => `Télécharger (${n})`,
  saveStep: (i, n) => (n > 1 ? `Enregistrer (${i}/${n})` : 'Enregistrer'),
  reviewButton: {
    google: 'Laisser un avis sur Google',
    gyg: 'Laisser un avis sur GetYourGuide',
    airbnb: 'Laisser un avis sur Airbnb',
    tripadvisor: 'Laisser un avis sur Tripadvisor',
    other: 'Laisser un avis',
  },
  doneTitle: 'Vos photos sont enregistrées',
  doneText: "Si la séance vous a plu, un petit avis m'aiderait énormément.",
  later: 'Plus tard',
  footerHome: 'Découvrir SabShots',
  footerSessions: 'Les séances photo',
  footerBlog: 'Le blog',
  footerShare: 'Me recommander à un ami',
  shareText: 'Le photographe qui a fait nos photos à Paris :',
  linkCopied: 'Lien copié',
  heroTitle: 'Vos photos sont prêtes 🎉',
  availableUntil: (date) => `Disponible jusqu'au ${date}`,
  letterTitle: 'Un mot de Yassir',
  galleryTitle: 'Vos photos',
  downloadAll: 'Télécharger toutes les photos',
  zipPart: (i, n) => (n > 1 ? `Fichier ${i} sur ${n}` : 'Toutes vos photos'),
  zipDetail: (count, size) => `${count} photos, ${size}`,
  saveToPhotos: 'Enregistrer dans mes Photos',
  saveBatch: (from, to) => (from === to ? `Photo ${from}` : `Photos ${from} à ${to}`),
  preparing: (done, total) => `Préparation ${done} sur ${total}`,
  saveNow: 'Enregistrer',
  saved: "C'est fait",
  retry: 'Réessayer',
  zipInstead: 'Télécharger plutôt les fichiers ZIP',
  photosInstead: 'Enregistrer plutôt dans mes Photos',
  download: 'Télécharger',
  save: 'Enregistrer',
  close: 'Fermer',
  previous: 'Photo précédente',
  next: 'Photo suivante',
  reviewTitle: 'Votre séance vous a plu ?',
  reviewText: "Un avis ne prend qu'une minute et aide d'autres voyageurs à me trouver. Merci infiniment pour votre soutien.",
  offersTitle: 'Pour profiter encore plus de vos photos',
  offers: {
    retouch: {
      title: 'Retouche professionnelle',
      text: 'Choisissez vos photos préférées et je les retouche à la main pour un rendu encore plus soigné.',
      cta: 'Commander la retouche',
    },
    vault: {
      title: 'Garder votre galerie en ligne',
      text: 'Vos photos restent en sécurité plus longtemps, pour que vous puissiez y revenir quand vous voulez.',
      cta: 'Garder ma galerie',
    },
    tip: {
      title: 'Laisser un pourboire',
      text: "Si votre séance vous a plu, un pourboire est une jolie façon de dire merci. Il n'est jamais attendu et toujours apprécié.",
      cta: 'Laisser un pourboire',
    },
    souvenir: {
      title: 'Un souvenir de Paris',
      text: 'Transformez vos photos préférées en un bel objet souvenir et rapportez un morceau de Paris chez vous.',
      cta: 'Voir les souvenirs',
    },
    activities: {
      title: 'Continuer votre voyage à Paris',
      text: "Voici ma sélection d'activités pour profiter du reste de votre séjour dans la ville.",
      cta: 'Voir les activités',
    },
    reopen: {
      title: 'Rouvrir ma galerie',
      text: 'Obtenez sept jours de plus pour télécharger toutes vos photos.',
      cta: 'Rouvrir ma galerie',
    },
  },
  contact: 'Écrire à Yassir sur WhatsApp',
  expiredTitle: 'Votre galerie a expiré',
  expiredText: (date) => `Vos photos sont encore conservées jusqu'au ${date}, puis elles seront définitivement supprimées. Vous pouvez rouvrir votre galerie avant cette date.`,
  reopenAsk: 'Demander à Yassir de la rouvrir',
  deletedTitle: "Cette galerie n'est plus disponible",
  deletedText: "Pour protéger votre vie privée, les photos sont supprimées quelques jours après la livraison. Écrivez à Yassir si vous avez besoin d'aide.",
  draftTitle: 'Vos photos sont presque prêtes',
  draftText: "Yassir prépare votre galerie. Vous recevrez un message dès qu'elle sera prête.",
  language: 'Langue',
}

const es: Dict = {
  pageTitle: 'Tus fotos | SabShots',
  metaDescription: 'Tu galería privada de tu sesión de fotos en París.',
  photoCount: (n) => (n === 1 ? '1 foto' : `${n} fotos`),
  downloadSub: (count, size) => `${count === 1 ? '1 foto' : `${count} fotos`} en calidad original, ${size}.`,
  downloadSubPhone: (count) => `${count === 1 ? '1 foto' : `${count} fotos`} en calidad original, directamente en tu galería.`,
  iosHint: 'Toca Descargar y luego elige',
  iosAction: 'Guardar imágenes',
  helpLink: '¿Algún problema? Escríbeme',
  letterOpen: 'Abrir la carta',
  letterClose: 'Cerrar la carta',
  galleryOpen: 'Ver las fotos',
  gallerySub: 'Míralas con calma y elige tus favoritas.',
  selectAll: 'Seleccionar todo',
  selectNone: 'Quitar la selección',
  selectPhoto: (name) => `Seleccionar ${name}`,
  downloadAllShort: 'Descargar todo',
  downloadSelected: (n) => `Descargar (${n})`,
  saveStep: (i, n) => (n > 1 ? `Guardar (${i}/${n})` : 'Guardar'),
  reviewButton: {
    google: 'Dejar una reseña en Google',
    gyg: 'Dejar una reseña en GetYourGuide',
    airbnb: 'Dejar una reseña en Airbnb',
    tripadvisor: 'Dejar una reseña en Tripadvisor',
    other: 'Dejar una reseña',
  },
  doneTitle: 'Tus fotos están guardadas',
  doneText: 'Si disfrutaste la sesión, una reseña rápida me ayudaría muchísimo.',
  later: 'Más tarde',
  footerHome: 'Descubrir SabShots',
  footerSessions: 'Sesiones de fotos',
  footerBlog: 'El blog',
  footerShare: 'Recomiéndame a un amigo',
  shareText: 'El fotógrafo que hizo nuestras fotos en París:',
  linkCopied: 'Enlace copiado',
  heroTitle: '¡Tus fotos están listas! 🎉',
  availableUntil: (date) => `Disponible hasta el ${date}`,
  letterTitle: 'Unas palabras de Yassir',
  galleryTitle: 'Tus fotos',
  downloadAll: 'Descargar todas las fotos',
  zipPart: (i, n) => (n > 1 ? `Archivo ${i} de ${n}` : 'Todas tus fotos'),
  zipDetail: (count, size) => `${count} fotos, ${size}`,
  saveToPhotos: 'Guardar en mis Fotos',
  saveBatch: (from, to) => (from === to ? `Foto ${from}` : `Fotos ${from} a ${to}`),
  preparing: (done, total) => `Preparando ${done} de ${total}`,
  saveNow: 'Guardar',
  saved: 'Listo',
  retry: 'Reintentar',
  zipInstead: 'Prefiero descargar los archivos ZIP',
  photosInstead: 'Prefiero guardar en mis Fotos',
  download: 'Descargar',
  save: 'Guardar',
  close: 'Cerrar',
  previous: 'Foto anterior',
  next: 'Foto siguiente',
  reviewTitle: '¿Te gustó tu sesión?',
  reviewText: 'Una reseña solo lleva un minuto y ayuda a otros viajeros a encontrarme. Muchísimas gracias por tu apoyo.',
  offersTitle: 'Para sacar aún más partido a tus fotos',
  offers: {
    retouch: {
      title: 'Retoque profesional',
      text: 'Elige tus fotos favoritas y las retocaré a mano para un resultado todavía más cuidado.',
      cta: 'Pedir el retoque',
    },
    vault: {
      title: 'Mantener tu galería en línea',
      text: 'Tus fotos se quedan seguras en línea durante más tiempo, para que vuelvas a ellas cuando quieras.',
      cta: 'Mantener mi galería',
    },
    tip: {
      title: 'Dejar una propina',
      text: 'Si te encantó tu sesión, una propina es una forma muy bonita de dar las gracias. Nunca se espera y siempre se agradece.',
      cta: 'Dejar una propina',
    },
    souvenir: {
      title: 'Un recuerdo de París',
      text: 'Convierte tus fotos favoritas en un recuerdo y llévate un pedacito de París a casa.',
      cta: 'Ver los recuerdos',
    },
    activities: {
      title: 'Sigue tu viaje por París',
      text: 'Aquí tienes mi selección de actividades para disfrutar del resto de tu estancia en la ciudad.',
      cta: 'Ver las actividades',
    },
    reopen: {
      title: 'Reabrir mi galería',
      text: 'Consigue siete días más para descargar todas tus fotos.',
      cta: 'Reabrir mi galería',
    },
  },
  contact: 'Escribir a Yassir por WhatsApp',
  expiredTitle: 'Tu galería ha caducado',
  expiredText: (date) => `Tus fotos se conservan hasta el ${date} y después se borrarán definitivamente. Puedes reabrir tu galería antes de esa fecha.`,
  reopenAsk: 'Pedir a Yassir que la reabra',
  deletedTitle: 'Esta galería ya no está disponible',
  deletedText: 'Para proteger tu privacidad, las fotos se borran unos días después de la entrega. Escribe a Yassir si necesitas ayuda.',
  draftTitle: 'Tus fotos están casi listas',
  draftText: 'Yassir está preparando tu galería. Recibirás un mensaje en cuanto esté lista.',
  language: 'Idioma',
}

const it: Dict = {
  pageTitle: 'Le tue foto | SabShots',
  metaDescription: 'La tua galleria privata del servizio fotografico a Parigi.',
  photoCount: (n) => `${n} foto`,
  downloadSub: (count, size) => `${count} foto in qualità originale, ${size}.`,
  downloadSubPhone: (count) => `${count} foto in qualità originale, direttamente nella tua galleria.`,
  iosHint: 'Tocca Scarica, poi scegli',
  iosAction: 'Salva immagini',
  helpLink: 'Qualche problema? Scrivimi',
  letterOpen: 'Apri la lettera',
  letterClose: 'Chiudi la lettera',
  galleryOpen: 'Vedi le foto',
  gallerySub: 'Sfogliale e scegli le tue preferite.',
  selectAll: 'Seleziona tutto',
  selectNone: 'Deseleziona tutto',
  selectPhoto: (name) => `Seleziona ${name}`,
  downloadAllShort: 'Scarica tutto',
  downloadSelected: (n) => `Scarica (${n})`,
  saveStep: (i, n) => (n > 1 ? `Salva (${i}/${n})` : 'Salva'),
  reviewButton: {
    google: 'Lascia una recensione su Google',
    gyg: 'Lascia una recensione su GetYourGuide',
    airbnb: 'Lascia una recensione su Airbnb',
    tripadvisor: 'Lascia una recensione su Tripadvisor',
    other: 'Lascia una recensione',
  },
  doneTitle: 'Le tue foto sono salvate',
  doneText: 'Se il servizio ti è piaciuto, una breve recensione mi aiuterebbe tantissimo.',
  later: 'Più tardi',
  footerHome: 'Scopri SabShots',
  footerSessions: 'Servizi fotografici',
  footerBlog: 'Il blog',
  footerShare: 'Consigliami a un amico',
  shareText: 'Il fotografo che ha fatto le nostre foto a Parigi:',
  linkCopied: 'Link copiato',
  heroTitle: 'Le tue foto sono pronte 🎉',
  availableUntil: (date) => `Disponibile fino al ${date}`,
  letterTitle: 'Due parole da Yassir',
  galleryTitle: 'Le tue foto',
  downloadAll: 'Scarica tutte le foto',
  zipPart: (i, n) => (n > 1 ? `File ${i} di ${n}` : 'Tutte le tue foto'),
  zipDetail: (count, size) => `${count} foto, ${size}`,
  saveToPhotos: 'Salva nelle mie Foto',
  saveBatch: (from, to) => (from === to ? `Foto ${from}` : `Foto da ${from} a ${to}`),
  preparing: (done, total) => `Preparazione ${done} di ${total}`,
  saveNow: 'Salva',
  saved: 'Fatto',
  retry: 'Riprova',
  zipInstead: 'Preferisco scaricare i file ZIP',
  photosInstead: 'Preferisco salvare nelle mie Foto',
  download: 'Scarica',
  save: 'Salva',
  close: 'Chiudi',
  previous: 'Foto precedente',
  next: 'Foto successiva',
  reviewTitle: 'Ti è piaciuto il servizio?',
  reviewText: 'Una recensione richiede solo un minuto e aiuta altri viaggiatori a trovarmi. Grazie di cuore per il tuo sostegno.',
  offersTitle: 'Per goderti ancora di più le tue foto',
  offers: {
    retouch: {
      title: 'Ritocco professionale',
      text: 'Scegli le tue foto preferite e le ritoccherò a mano per un risultato ancora più curato.',
      cta: 'Ordina il ritocco',
    },
    vault: {
      title: 'Mantieni la galleria online',
      text: 'Le tue foto restano al sicuro online più a lungo, così puoi tornarci quando vuoi.',
      cta: 'Mantieni la mia galleria',
    },
    tip: {
      title: 'Lascia una mancia',
      text: 'Se il servizio ti è piaciuto, una mancia è un bel modo per dire grazie. Non è mai dovuta ed è sempre apprezzata.',
      cta: 'Lascia una mancia',
    },
    souvenir: {
      title: 'Un ricordo di Parigi',
      text: 'Trasforma le tue foto preferite in un ricordo e porta a casa un pezzetto di Parigi.',
      cta: 'Scopri i ricordi',
    },
    activities: {
      title: 'Continua il tuo viaggio a Parigi',
      text: 'Ecco la mia selezione di attività per goderti il resto del tuo soggiorno in città.',
      cta: 'Scopri le attività',
    },
    reopen: {
      title: 'Riapri la mia galleria',
      text: 'Ottieni altri sette giorni per scaricare tutte le tue foto.',
      cta: 'Riapri la mia galleria',
    },
  },
  contact: 'Scrivi a Yassir su WhatsApp',
  expiredTitle: 'La tua galleria è scaduta',
  expiredText: (date) => `Le tue foto sono conservate fino al ${date}, poi verranno eliminate definitivamente. Puoi riaprire la galleria prima di quella data.`,
  reopenAsk: 'Chiedi a Yassir di riaprirla',
  deletedTitle: 'Questa galleria non è più disponibile',
  deletedText: 'Per proteggere la tua privacy, le foto vengono eliminate pochi giorni dopo la consegna. Scrivi a Yassir se hai bisogno di aiuto.',
  draftTitle: 'Le tue foto sono quasi pronte',
  draftText: 'Yassir sta preparando la tua galleria. Riceverai un messaggio appena sarà pronta.',
  language: 'Lingua',
}

const de: Dict = {
  pageTitle: 'Ihre Fotos | SabShots',
  metaDescription: 'Ihre private Galerie von Ihrem Fotoshooting in Paris.',
  photoCount: (n) => (n === 1 ? '1 Foto' : `${n} Fotos`),
  downloadSub: (count, size) => `${count === 1 ? '1 Foto' : `${count} Fotos`} in Originalqualität, ${size}.`,
  downloadSubPhone: (count) => `${count === 1 ? '1 Foto' : `${count} Fotos`} in Originalqualität, direkt in Ihre Galerie.`,
  iosHint: 'Tippen Sie auf Herunterladen und wählen Sie dann',
  iosAction: 'Bilder sichern',
  helpLink: 'Probleme? Schreiben Sie mir',
  letterOpen: 'Brief öffnen',
  letterClose: 'Brief schließen',
  galleryOpen: 'Fotos ansehen',
  gallerySub: 'Stöbern Sie in Ruhe und wählen Sie Ihre Favoriten.',
  selectAll: 'Alle auswählen',
  selectNone: 'Auswahl aufheben',
  selectPhoto: (name) => `${name} auswählen`,
  downloadAllShort: 'Alle herunterladen',
  downloadSelected: (n) => `Herunterladen (${n})`,
  saveStep: (i, n) => (n > 1 ? `Sichern (${i}/${n})` : 'Sichern'),
  reviewButton: {
    google: 'Bewertung auf Google schreiben',
    gyg: 'Bewertung auf GetYourGuide schreiben',
    airbnb: 'Bewertung auf Airbnb schreiben',
    tripadvisor: 'Bewertung auf Tripadvisor schreiben',
    other: 'Bewertung schreiben',
  },
  doneTitle: 'Ihre Fotos sind gespeichert',
  doneText: 'Wenn Ihnen das Shooting gefallen hat, hilft mir eine kurze Bewertung enorm.',
  later: 'Später',
  footerHome: 'SabShots entdecken',
  footerSessions: 'Fotoshootings',
  footerBlog: 'Der Blog',
  footerShare: 'Empfehlen Sie mich weiter',
  shareText: 'Der Fotograf, der unsere Fotos in Paris gemacht hat:',
  linkCopied: 'Link kopiert',
  heroTitle: 'Ihre Fotos sind fertig 🎉',
  availableUntil: (date) => `Verfügbar bis zum ${date}`,
  letterTitle: 'Ein paar Worte von Yassir',
  galleryTitle: 'Ihre Fotos',
  downloadAll: 'Alle Fotos herunterladen',
  zipPart: (i, n) => (n > 1 ? `Datei ${i} von ${n}` : 'Alle Ihre Fotos'),
  zipDetail: (count, size) => `${count} Fotos, ${size}`,
  saveToPhotos: 'In meinen Fotos sichern',
  saveBatch: (from, to) => (from === to ? `Foto ${from}` : `Fotos ${from} bis ${to}`),
  preparing: (done, total) => `Vorbereitung ${done} von ${total}`,
  saveNow: 'Sichern',
  saved: 'Erledigt',
  retry: 'Erneut versuchen',
  zipInstead: 'Lieber die ZIP-Dateien herunterladen',
  photosInstead: 'Lieber direkt in meinen Fotos sichern',
  download: 'Herunterladen',
  save: 'Sichern',
  close: 'Schließen',
  previous: 'Vorheriges Foto',
  next: 'Nächstes Foto',
  reviewTitle: 'Hat Ihnen das Shooting gefallen?',
  reviewText: 'Eine Bewertung dauert nur eine Minute und hilft anderen Reisenden, mich zu finden. Vielen herzlichen Dank für Ihre Unterstützung.',
  offersTitle: 'Damit Sie noch mehr von Ihren Fotos haben',
  offers: {
    retouch: {
      title: 'Professionelle Retusche',
      text: 'Wählen Sie Ihre Lieblingsfotos aus, und ich retuschiere sie von Hand für ein noch feineres Ergebnis.',
      cta: 'Retusche bestellen',
    },
    vault: {
      title: 'Galerie online behalten',
      text: 'Ihre Fotos bleiben länger sicher online, damit Sie jederzeit zu ihnen zurückkehren können.',
      cta: 'Meine Galerie behalten',
    },
    tip: {
      title: 'Trinkgeld geben',
      text: 'Wenn Ihnen das Shooting gefallen hat, ist ein Trinkgeld ein schönes Dankeschön. Es wird nie erwartet und immer geschätzt.',
      cta: 'Trinkgeld geben',
    },
    souvenir: {
      title: 'Ein Andenken an Paris',
      text: 'Verwandeln Sie Ihre Lieblingsfotos in ein Andenken und nehmen Sie ein Stück Paris mit nach Hause.',
      cta: 'Andenken ansehen',
    },
    activities: {
      title: 'Ihre Reise in Paris fortsetzen',
      text: 'Hier ist meine Auswahl an Aktivitäten, damit Sie den Rest Ihres Aufenthalts in der Stadt genießen.',
      cta: 'Aktivitäten ansehen',
    },
    reopen: {
      title: 'Meine Galerie wieder öffnen',
      text: 'Erhalten Sie sieben weitere Tage, um alle Ihre Fotos herunterzuladen.',
      cta: 'Meine Galerie wieder öffnen',
    },
  },
  contact: 'Yassir auf WhatsApp schreiben',
  expiredTitle: 'Ihre Galerie ist abgelaufen',
  expiredText: (date) => `Ihre Fotos werden noch bis zum ${date} aufbewahrt und danach endgültig gelöscht. Sie können Ihre Galerie vor diesem Datum wieder öffnen.`,
  reopenAsk: 'Yassir bitten, sie wieder zu öffnen',
  deletedTitle: 'Diese Galerie ist nicht mehr verfügbar',
  deletedText: 'Zum Schutz Ihrer Privatsphäre werden die Fotos einige Tage nach der Lieferung gelöscht. Schreiben Sie Yassir, wenn Sie Hilfe brauchen.',
  draftTitle: 'Ihre Fotos sind fast fertig',
  draftText: 'Yassir bereitet Ihre Galerie vor. Sie erhalten eine Nachricht, sobald sie fertig ist.',
  language: 'Sprache',
}

const pt: Dict = {
  pageTitle: 'Suas fotos | SabShots',
  metaDescription: 'A sua galeria privada da sessão de fotos em Paris.',
  photoCount: (n) => (n === 1 ? '1 foto' : `${n} fotos`),
  downloadSub: (count, size) => `${count === 1 ? '1 foto' : `${count} fotos`} em qualidade original, ${size}.`,
  downloadSubPhone: (count) => `${count === 1 ? '1 foto' : `${count} fotos`} em qualidade original, direto na sua galeria.`,
  iosHint: 'Toque em Baixar e depois escolha',
  iosAction: 'Salvar imagens',
  helpLink: 'Algum problema? Fale comigo',
  letterOpen: 'Abrir a carta',
  letterClose: 'Fechar a carta',
  galleryOpen: 'Ver as fotos',
  gallerySub: 'Veja com calma e escolha as suas preferidas.',
  selectAll: 'Selecionar tudo',
  selectNone: 'Desmarcar tudo',
  selectPhoto: (name) => `Selecionar ${name}`,
  downloadAllShort: 'Baixar tudo',
  downloadSelected: (n) => `Baixar (${n})`,
  saveStep: (i, n) => (n > 1 ? `Salvar (${i}/${n})` : 'Salvar'),
  reviewButton: {
    google: 'Deixar uma avaliação no Google',
    gyg: 'Deixar uma avaliação no GetYourGuide',
    airbnb: 'Deixar uma avaliação no Airbnb',
    tripadvisor: 'Deixar uma avaliação no Tripadvisor',
    other: 'Deixar uma avaliação',
  },
  doneTitle: 'Suas fotos estão salvas',
  doneText: 'Se você gostou da sessão, uma avaliação rápida me ajudaria muito.',
  later: 'Mais tarde',
  footerHome: 'Conhecer a SabShots',
  footerSessions: 'Sessões de fotos',
  footerBlog: 'O blog',
  footerShare: 'Me indique para um amigo',
  shareText: 'O fotógrafo que fez as nossas fotos em Paris:',
  linkCopied: 'Link copiado',
  heroTitle: 'Suas fotos estão prontas 🎉',
  availableUntil: (date) => `Disponível até ${date}`,
  letterTitle: 'Uma palavra de Yassir',
  galleryTitle: 'Suas fotos',
  downloadAll: 'Baixar todas as fotos',
  zipPart: (i, n) => (n > 1 ? `Arquivo ${i} de ${n}` : 'Todas as suas fotos'),
  zipDetail: (count, size) => `${count} fotos, ${size}`,
  saveToPhotos: 'Salvar nas minhas Fotos',
  saveBatch: (from, to) => (from === to ? `Foto ${from}` : `Fotos ${from} a ${to}`),
  preparing: (done, total) => `Preparando ${done} de ${total}`,
  saveNow: 'Salvar',
  saved: 'Pronto',
  retry: 'Tentar de novo',
  zipInstead: 'Prefiro baixar os arquivos ZIP',
  photosInstead: 'Prefiro salvar nas minhas Fotos',
  download: 'Baixar',
  save: 'Salvar',
  close: 'Fechar',
  previous: 'Foto anterior',
  next: 'Próxima foto',
  reviewTitle: 'Você gostou da sua sessão?',
  reviewText: 'Uma avaliação leva só um minuto e ajuda outros viajantes a me encontrar. Muito obrigado pelo seu apoio.',
  offersTitle: 'Para aproveitar ainda mais as suas fotos',
  offers: {
    retouch: {
      title: 'Retoque profissional',
      text: 'Escolha as suas fotos favoritas e eu faço o retoque à mão para um resultado ainda mais caprichado.',
      cta: 'Pedir o retoque',
    },
    vault: {
      title: 'Manter sua galeria online',
      text: 'Suas fotos ficam seguras online por mais tempo, para você voltar a elas quando quiser.',
      cta: 'Manter minha galeria',
    },
    tip: {
      title: 'Deixar uma gorjeta',
      text: 'Se você adorou a sua sessão, uma gorjeta é um jeito carinhoso de agradecer. Ela nunca é esperada e sempre é apreciada.',
      cta: 'Deixar uma gorjeta',
    },
    souvenir: {
      title: 'Uma lembrança de Paris',
      text: 'Transforme as suas fotos favoritas em uma lembrança e leve um pedacinho de Paris para casa.',
      cta: 'Ver as lembranças',
    },
    activities: {
      title: 'Continue a sua viagem em Paris',
      text: 'Aqui está a minha seleção de atividades para aproveitar o resto da sua estadia na cidade.',
      cta: 'Ver as atividades',
    },
    reopen: {
      title: 'Reabrir minha galeria',
      text: 'Ganhe mais sete dias para baixar todas as suas fotos.',
      cta: 'Reabrir minha galeria',
    },
  },
  contact: 'Falar com Yassir no WhatsApp',
  expiredTitle: 'Sua galeria expirou',
  expiredText: (date) => `Suas fotos ainda ficam guardadas até ${date} e depois serão apagadas definitivamente. Você pode reabrir a sua galeria antes dessa data.`,
  reopenAsk: 'Pedir a Yassir para reabrir',
  deletedTitle: 'Esta galeria não está mais disponível',
  deletedText: 'Para proteger a sua privacidade, as fotos são apagadas alguns dias depois da entrega. Escreva para Yassir se precisar de ajuda.',
  draftTitle: 'Suas fotos estão quase prontas',
  draftText: 'Yassir está preparando a sua galeria. Você vai receber uma mensagem assim que ela estiver pronta.',
  language: 'Idioma',
}

export const DICTS: Record<Lang, Dict> = { en, fr, es, it, de, pt }

// Personal letters, prefilled from the session type. Short on purpose: they are
// read on a phone, in a folded envelope the client chooses to open. The
// greeting uses the first name typed in the admin, and the handwritten
// signature is added by the page.
const GREETING: Record<Lang, (name: string) => string> = {
  en: (name) => (name ? `Hi ${name},` : 'Hi,'),
  fr: (name) => (name ? `Bonjour ${name},` : 'Bonjour,'),
  es: (name) => (name ? `Hola, ${name}:` : 'Hola:'),
  it: (name) => (name ? `Ciao ${name},` : 'Ciao,'),
  de: (name) => (name ? `Hallo ${name},` : 'Hallo,'),
  pt: (name) => (name ? `Olá, ${name}!` : 'Olá!'),
}

const CLOSING: Record<Lang, string> = {
  en: 'Take care,',
  fr: 'À bientôt,',
  es: 'Un abrazo,',
  it: 'A presto,',
  de: 'Herzliche Grüße,',
  pt: 'Um abraço,',
}

export const SIGNATURE = 'Yassir'

export const LETTERS: Record<Lang, Record<SessionType, string>> = {
  en: {
    solo: `Thank you for that walk through Paris. A solo session is never easy, and yet you found your rhythm very quickly. My favourite shots are the ones where you forgot about the camera.

Take your time going through them. I hope they bring you back to Paris a little, every time you look.`,
    couple: `Thank you for letting me tag along on your walk together. I spent the session watching for the moments between poses, when you stopped paying attention to me. Those are often the best photos.

They are yours now. Print one or two, and come back to them on the days you miss Paris.`,
    proposal: `I think I was almost as nervous as you were. Thank you for trusting me with that moment, there is no second take on a proposal. And that yes is one I won't forget.

Congratulations to you both. I hope these photos let you relive the scene every time you open them.`,
    honeymoon: `Congratulations on your wedding! Thank you for saving a little of your honeymoon for a session with me. You were easy to photograph, you never stopped smiling.

I hope these photos find a place next to your wedding album, and that you look at them again on every anniversary.`,
    family: `Thank you for this family session. Not everything went to plan, and that's a good thing: the most honest photos often happen in those moments.

I hope a few of them end up on a wall or in an album, and that they remind you of this trip to Paris for a long time.`,
    friends: `Thank you for this session with your friends. I rarely laugh that much at work. You were relaxed from the very first photo, which made my job very easy.

Share them with the whole group. I hope they remind you of this trip and of all the jokes only you understand.`,
    birthday: `Happy birthday once more! Thank you for celebrating with me in the streets of Paris. I really enjoyed being part of your day.

I hope these photos take you back to that day every time you look at them, and that they make you want to do it again next year.`,
  },
  fr: {
    solo: `Merci pour cette balade dans Paris. Une séance en solo, ce n'est jamais évident, et pourtant vous avez vite trouvé vos marques. Mes photos préférées sont celles où vous avez oublié l'appareil.

Prenez le temps de les regarder tranquillement. J'espère qu'elles vous ramèneront un peu à Paris à chaque fois.`,
    couple: `Merci de m'avoir embarqué dans votre balade à deux. J'ai passé la séance à guetter les moments entre deux poses, quand vous ne faisiez plus attention à moi. Ce sont souvent les plus belles photos.

Elles sont à vous maintenant. Imprimez-en une ou deux, et revenez les voir les jours où Paris vous manque.`,
    proposal: `Je crois que j'avais le trac presque autant que vous. Merci de m'avoir fait confiance pour ce moment-là, on n'a pas droit à une deuxième prise. Et ce oui, je ne suis pas près de l'oublier.

Toutes mes félicitations à tous les deux. J'espère que ces photos vous feront revivre la scène chaque fois que vous les ouvrirez.`,
    honeymoon: `Félicitations pour votre mariage ! Merci d'avoir gardé un peu de votre lune de miel pour une séance avec moi. Vous photographier était facile, vous n'arrêtiez pas de sourire.

J'espère que ces photos trouveront leur place à côté de celles du mariage, et que vous les ressortirez à chaque anniversaire.`,
    family: `Merci pour cette séance en famille. Tout ne s'est pas passé comme prévu, et c'est tant mieux : les photos les plus vraies arrivent souvent dans ces moments-là.

J'espère que quelques-unes finiront sur un mur ou dans un album, et qu'elles vous rappelleront ce voyage à Paris pendant longtemps.`,
    friends: `Merci pour cette séance entre amis. J'ai rarement autant ri en travaillant. Vous étiez à l'aise dès la première photo, et ça m'a beaucoup facilité la tâche.

Partagez-les avec toute la bande. J'espère qu'elles vous rappelleront ce voyage et toutes les blagues que vous êtes seuls à comprendre.`,
    birthday: `Encore joyeux anniversaire ! Merci de l'avoir fêté avec moi dans les rues de Paris. J'ai beaucoup aimé faire partie de cette journée.

J'espère que ces photos vous y ramèneront chaque fois que vous les regarderez, et qu'elles vous donneront envie de recommencer l'année prochaine.`,
  },
  es: {
    solo: `Gracias por ese paseo por París. Una sesión en solitario nunca es fácil, y aun así encontraste tu ritmo muy rápido. Mis fotos favoritas son las que tomé cuando te olvidaste de la cámara.

Míralas con calma. Ojalá te lleven un poco de vuelta a París cada vez que las veas.`,
    couple: `Gracias por dejarme acompañarlos en su paseo juntos. Pasé la sesión atento a los momentos entre pose y pose, cuando ya no me prestaban atención. Esas suelen ser las mejores fotos.

Ahora son suyas. Impriman una o dos, y vuelvan a mirarlas los días en que echen de menos París.`,
    proposal: `Creo que yo estaba casi tan nervioso como ustedes. Gracias por confiarme ese momento, en una pedida no hay segunda toma. Y ese sí no lo voy a olvidar.

Muchísimas felicidades a los dos. Ojalá estas fotos les hagan revivir la escena cada vez que las abran.`,
    honeymoon: `¡Felicidades por su boda! Gracias por guardar un poco de su luna de miel para una sesión conmigo. Fotografiarlos fue fácil, no dejaban de sonreír.

Ojalá estas fotos encuentren su sitio junto a las de la boda, y que las vuelvan a mirar en cada aniversario.`,
    family: `Gracias por esta sesión en familia. No todo salió según el plan, y menos mal: las fotos más auténticas suelen nacer en esos momentos.

Ojalá algunas terminen en una pared o en un álbum, y que les recuerden este viaje a París durante mucho tiempo.`,
    friends: `Gracias por esta sesión con sus amigos. Pocas veces me río tanto trabajando. Estaban a gusto desde la primera foto, y eso me lo puso muy fácil.

Compártanlas con todo el grupo. Ojalá les recuerden este viaje y todas las bromas que solo ustedes entienden.`,
    birthday: `¡Feliz cumpleaños otra vez! Gracias por celebrarlo conmigo por las calles de París. Me encantó formar parte de tu día.

Ojalá estas fotos te lleven de vuelta a ese día cada vez que las mires, y que te den ganas de repetir el año que viene.`,
  },
  it: {
    solo: `Grazie per quella passeggiata a Parigi. Un servizio fotografico in solitaria non è mai facile, eppure hai trovato subito il tuo ritmo. Le mie foto preferite sono quelle in cui la macchina fotografica non esisteva più per te.

Guardale con calma. Spero che ti riportino un po' a Parigi ogni volta.`,
    couple: `Grazie per avermi portato con voi nella vostra passeggiata a due. Ho passato il servizio a cercare i momenti tra una posa e l'altra, quando non mi guardavate più. Spesso sono le foto più belle.

Adesso sono vostre. Stampatene una o due, e tornate a guardarle nei giorni in cui Parigi vi manca.`,
    proposal: `Credo di essere stato emozionato quasi quanto voi. Grazie per avermi affidato quel momento, in una proposta non esiste una seconda occasione. E quel sì non lo dimenticherò.

Congratulazioni a entrambi. Spero che queste foto vi facciano rivivere la scena ogni volta che le aprite.`,
    honeymoon: `Congratulazioni per il matrimonio! Grazie per aver tenuto un po' della vostra luna di miele per un servizio con me. Fotografarvi è stato facile, non smettevate di sorridere.

Spero che queste foto trovino posto accanto a quelle del matrimonio, e che le riguardiate a ogni anniversario.`,
    family: `Grazie per questo servizio in famiglia. Non tutto è andato come previsto, ed è meglio così: le foto più vere nascono spesso in quei momenti.

Spero che qualcuna finisca su una parete o in un album, e che vi ricordi a lungo questo viaggio a Parigi.`,
    friends: `Grazie per questo servizio con i vostri amici. Raramente rido così tanto mentre lavoro. Eravate a vostro agio dalla prima foto, e mi avete reso il lavoro facilissimo.

Condividetele con tutto il gruppo. Spero che vi ricordino questo viaggio e tutte le battute che capite solo voi.`,
    birthday: `Ancora buon compleanno! Grazie per averlo festeggiato con me per le strade di Parigi. Mi ha fatto davvero piacere far parte della tua giornata.

Spero che queste foto ti riportino a quel giorno ogni volta che le guardi, e che ti facciano venire voglia di rifarlo l'anno prossimo.`,
  },
  de: {
    solo: `vielen Dank für diesen Spaziergang durch Paris. Ein Shooting allein ist nie ganz einfach, und trotzdem haben Sie sehr schnell Ihren Rhythmus gefunden. Meine Lieblingsfotos sind die, auf denen Sie die Kamera vergessen haben.

Nehmen Sie sich Zeit, sie in Ruhe anzuschauen. Ich hoffe, sie bringen Sie jedes Mal ein kleines Stück zurück nach Paris.`,
    couple: `vielen Dank, dass ich Sie auf Ihrem Spaziergang zu zweit begleiten durfte. Ich habe das ganze Shooting über auf die Momente zwischen den Posen gewartet, wenn Sie nicht mehr auf mich geachtet haben. Das sind oft die schönsten Fotos.

Jetzt gehören sie Ihnen. Drucken Sie ein oder zwei aus und schauen Sie sie an den Tagen an, an denen Ihnen Paris fehlt.`,
    proposal: `ich glaube, ich war fast so nervös wie Sie. Danke, dass Sie mir diesen Moment anvertraut haben, bei einem Antrag gibt es keine zweite Aufnahme. Und dieses Ja werde ich so schnell nicht vergessen.

Herzlichen Glückwunsch an Sie beide. Ich hoffe, diese Fotos lassen Sie die Szene jedes Mal neu erleben, wenn Sie sie öffnen.`,
    honeymoon: `herzlichen Glückwunsch zur Hochzeit! Danke, dass Sie ein Stück Ihrer Flitterwochen für ein Shooting mit mir reserviert haben. Sie zu fotografieren war leicht, Sie haben die ganze Zeit gelächelt.

Ich hoffe, diese Fotos bekommen einen Platz neben Ihrem Hochzeitsalbum und Sie schauen sie an jedem Hochzeitstag wieder an.`,
    family: `vielen Dank für dieses Familienshooting. Es lief nicht immer alles nach Plan, und das ist gut so: Die ehrlichsten Fotos entstehen oft genau in solchen Momenten.

Ich hoffe, einige davon landen an einer Wand oder in einem Album und erinnern Sie noch lange an diese Reise nach Paris.`,
    friends: `vielen Dank für dieses Shooting mit Ihren Freunden. Ich lache selten so viel bei der Arbeit. Sie waren vom ersten Foto an locker, und das hat mir die Arbeit sehr leicht gemacht.

Teilen Sie die Bilder mit der ganzen Gruppe. Ich hoffe, sie erinnern Sie an diese Reise und an all die Witze, die nur Sie verstehen.`,
    birthday: `noch einmal alles Gute zum Geburtstag! Danke, dass Sie ihn mit mir in den Straßen von Paris gefeiert haben. Es war schön, Teil Ihres Tages zu sein.

Ich hoffe, diese Fotos bringen Sie jedes Mal zurück zu diesem Tag und machen Lust, es nächstes Jahr wieder zu tun.`,
  },
  pt: {
    solo: `Obrigado por aquele passeio por Paris. Uma sessão individual nunca é fácil, e mesmo assim você encontrou o seu ritmo muito rápido. As minhas fotos preferidas são aquelas em que você esqueceu da câmera.

Veja as fotos com calma. Espero que elas levem você um pouco de volta a Paris a cada vez.`,
    couple: `Obrigado por me deixar acompanhar o passeio de vocês dois. Passei a sessão esperando os momentos entre uma pose e outra, quando vocês já não prestavam atenção em mim. Muitas vezes são as fotos mais bonitas.

Agora elas são de vocês. Imprimam uma ou duas, e voltem a olhar para elas nos dias em que sentirem saudade de Paris.`,
    proposal: `Acho que eu estava quase tão nervoso quanto vocês. Obrigado por me confiarem esse momento, num pedido não existe segunda tomada. E esse sim eu não vou esquecer.

Parabéns aos dois. Espero que estas fotos façam vocês reviverem a cena toda vez que as abrirem.`,
    honeymoon: `Parabéns pelo casamento! Obrigado por guardarem um pedacinho da lua de mel para uma sessão comigo. Fotografar vocês foi fácil, vocês não paravam de sorrir.

Espero que estas fotos ganhem um lugar ao lado das do casamento, e que vocês voltem a vê-las a cada aniversário.`,
    family: `Obrigado por esta sessão em família. Nem tudo saiu como planejado, e ainda bem: as fotos mais verdadeiras costumam nascer nesses momentos.

Espero que algumas acabem numa parede ou num álbum, e que lembrem vocês desta viagem a Paris por muito tempo.`,
    friends: `Obrigado por esta sessão com os seus amigos. Raramente rio tanto trabalhando. Vocês estavam à vontade desde a primeira foto, e isso facilitou muito o meu trabalho.

Compartilhem com o grupo todo. Espero que elas lembrem vocês desta viagem e de todas as piadas que só vocês entendem.`,
    birthday: `Feliz aniversário mais uma vez! Obrigado por comemorar comigo pelas ruas de Paris. Adorei fazer parte do seu dia.

Espero que estas fotos levem você de volta a esse dia sempre que olhar para elas, e que deem vontade de repetir no ano que vem.`,
  },
}

export function letterFor(lang: Lang, type: SessionType, name: string): string {
  return `${GREETING[lang](name.trim())}\n\n${LETTERS[lang][type]}\n\n${CLOSING[lang]}`
}

// Removes a typed signature at the end of a custom letter, since the page adds
// the handwritten one.
export function letterBody(text: string): string {
  return text.replace(/\n+\s*Yassir\s*$/i, '').trimEnd()
}

// Message Yassir copies into WhatsApp to send the link.
export function whatsappMessage(lang: Lang, name: string, url: string, until: string): string {
  const m: Record<Lang, string> = {
    en: `Hi ${name}, your photos from our session in Paris are ready. You can view and download them here:\n${url}\n\nThe link stays open for 7 days, until ${until}. I hope you love them!\nYassir, SabShots`,
    fr: `Bonjour ${name}, vos photos de notre séance à Paris sont prêtes. Vous pouvez les voir et les télécharger ici :\n${url}\n\nLe lien reste ouvert pendant 7 jours, jusqu'au ${until}. J'espère qu'elles vous plairont !\nYassir, SabShots`,
    es: `Hola, ${name}, tus fotos de nuestra sesión en París ya están listas. Puedes verlas y descargarlas aquí:\n${url}\n\nEl enlace estará disponible durante 7 días, hasta el ${until}. ¡Espero que te encanten!\nYassir, SabShots`,
    it: `Ciao ${name}, le foto del nostro servizio a Parigi sono pronte. Puoi vederle e scaricarle qui:\n${url}\n\nIl link resta attivo per 7 giorni, fino al ${until}. Spero che ti piacciano!\nYassir, SabShots`,
    de: `Hallo ${name}, Ihre Fotos von unserem Shooting in Paris sind fertig. Hier können Sie sie ansehen und herunterladen:\n${url}\n\nDer Link ist 7 Tage lang aktiv, bis zum ${until}. Ich hoffe, sie gefallen Ihnen!\nYassir, SabShots`,
    pt: `Olá, ${name}, as suas fotos da nossa sessão em Paris estão prontas. Você pode ver e baixar aqui:\n${url}\n\nO link fica disponível por 7 dias, até ${until}. Espero que você goste!\nYassir, SabShots`,
  }
  return m[lang]
}

export function formatDate(lang: Lang, ms: number): string {
  return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(ms)
}
