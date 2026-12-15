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
  helpLink: string
  zipPart: (i: number, n: number) => string
  zipDetail: (count: number, size: string) => string
  saveNow: string
  saved: string
  retry: string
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
  saveNow: 'Save',
  saved: 'Done',
  retry: 'Try again',
  download: 'Download',
  save: 'Save',
  close: 'Close',
  previous: 'Previous photo',
  next: 'Next photo',
  reviewTitle: 'Did you enjoy your session?',
  reviewText: "Your review helps the next traveller make up their mind. It's the best thank-you you could give me.",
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
  saveNow: 'Enregistrer',
  saved: "C'est fait",
  retry: 'Réessayer',
  download: 'Télécharger',
  save: 'Enregistrer',
  close: 'Fermer',
  previous: 'Photo précédente',
  next: 'Photo suivante',
  reviewTitle: 'Votre séance vous a plu ?',
  reviewText: "Votre avis aide le prochain voyageur à se décider. C'est le plus beau merci que vous puissiez me faire.",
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
  saveNow: 'Guardar',
  saved: 'Listo',
  retry: 'Reintentar',
  download: 'Descargar',
  save: 'Guardar',
  close: 'Cerrar',
  previous: 'Foto anterior',
  next: 'Foto siguiente',
  reviewTitle: '¿Te gustó tu sesión?',
  reviewText: 'Tu reseña ayuda al próximo viajero a decidirse. Es el mejor agradecimiento que podrías darme.',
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
  saveNow: 'Salva',
  saved: 'Fatto',
  retry: 'Riprova',
  download: 'Scarica',
  save: 'Salva',
  close: 'Chiudi',
  previous: 'Foto precedente',
  next: 'Foto successiva',
  reviewTitle: 'Ti è piaciuto il servizio?',
  reviewText: 'La tua recensione aiuta il prossimo viaggiatore a decidersi. È il grazie più bello che potresti farmi.',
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
  saveNow: 'Sichern',
  saved: 'Erledigt',
  retry: 'Erneut versuchen',
  download: 'Herunterladen',
  save: 'Sichern',
  close: 'Schließen',
  previous: 'Vorheriges Foto',
  next: 'Nächstes Foto',
  reviewTitle: 'Hat Ihnen das Shooting gefallen?',
  reviewText: 'Ihre Bewertung hilft dem nächsten Reisenden bei seiner Entscheidung. Ein schöneres Dankeschön gibt es für mich nicht.',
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
  saveNow: 'Salvar',
  saved: 'Pronto',
  retry: 'Tentar de novo',
  download: 'Baixar',
  save: 'Salvar',
  close: 'Fechar',
  previous: 'Foto anterior',
  next: 'Próxima foto',
  reviewTitle: 'Você gostou da sua sessão?',
  reviewText: 'Sua avaliação ajuda o próximo viajante a se decidir. É o melhor agradecimento que você pode me dar.',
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
    solo: `Thank you for that walk through Paris. Posing in front of a camera is never easy, and yet you found your feet very quickly. I looked for the angles and the light that suited you best.

I hope you enjoy looking at these photos as much as I enjoyed taking them.`,
    couple: `Thank you for making a little room for me in your day in Paris. It was a real pleasure to photograph you together, and I chose every image with care.

I hope these photos take you back to that moment, and that one or two end up framed at home.`,
    proposal: `Congratulations to you both! There is no second take on a proposal, so thank you for trusting me with that moment. I was happy to be there to see it.

I hope these photos remind you for a long time of what you felt right then.`,
    honeymoon: `Congratulations on your wedding! Thank you for setting aside a little of your honeymoon for this session. It is always a pleasure to photograph two people who have just said yes.

I hope these photos find a place next to your wedding pictures, and that you bring them out again on every anniversary.`,
    family: `Thank you for this family session. It was a pleasure to spend this time with you in Paris, and I made sure everyone had their place in the photos.

I hope they make you smile for a long time, and that one of them ends up in a frame at home.`,
    friends: `Thank you for the lovely time together in Paris. I made sure everyone looked their best in the photos. Feel free to share them with each other, that is what they are for.

I hope they bring this day back with a smile, every time you look at them.`,
    birthday: `Happy birthday once more! Thank you for choosing to spend part of your day with me in the streets of Paris. I was glad to be part of it.

I hope these photos take you back to that day every time you look at them.`,
  },
  fr: {
    solo: `Merci pour cette balade dans Paris. Poser devant un appareil n'a rien d'évident, et vous avez pourtant trouvé vos marques très vite. J'ai cherché les angles et la lumière qui vous mettaient le plus en valeur.

J'espère que vous aurez autant de plaisir à regarder ces photos que j'en ai eu à les prendre.`,
    couple: `Merci de m'avoir fait une petite place dans votre journée à Paris. C'était un vrai plaisir de vous photographier ensemble, et j'ai choisi chaque image avec soin.

J'espère que ces photos vous ramèneront à ce moment, et qu'une ou deux finiront encadrées chez vous.`,
    proposal: `Toutes mes félicitations à vous deux ! Une demande, ça ne se refait pas, alors merci de m'avoir confié ce moment. J'ai été heureux d'être là pour le voir.

J'espère que ces photos vous rappelleront longtemps ce que vous avez ressenti à cet instant.`,
    honeymoon: `Félicitations pour votre mariage ! Merci d'avoir pris un peu de votre lune de miel pour cette séance. C'est toujours un plaisir de photographier deux personnes qui viennent de se dire oui.

J'espère que ces photos trouveront leur place à côté de celles du mariage, et que vous les ressortirez à chaque anniversaire.`,
    family: `Merci pour cette séance en famille. C'était un plaisir de passer ce moment avec vous à Paris, et j'ai veillé à ce que chacun ait sa place sur les photos.

J'espère qu'elles vous feront sourire longtemps, et que l'une d'elles finira dans un cadre à la maison.`,
    friends: `Merci pour ce bon moment passé ensemble à Paris. J'ai fait attention à ce que chacun soit à son avantage sur les photos. Vous pouvez bien sûr les partager entre vous, elles sont faites pour ça.

J'espère qu'elles vous rappelleront cette journée avec le sourire, chaque fois que vous les regarderez.`,
    birthday: `Encore joyeux anniversaire ! Merci d'avoir choisi de passer un moment de cette journée avec moi dans les rues de Paris. J'ai été content d'en faire partie.

J'espère que ces photos vous ramèneront à ce jour chaque fois que vous les regarderez.`,
  },
  es: {
    solo: `Gracias por ese paseo por París. Posar delante de una cámara nunca es fácil, y aun así encontraste tu sitio muy rápido. Busqué los ángulos y la luz que más te favorecían.

Ojalá disfrutes viendo estas fotos tanto como yo disfruté haciéndolas.`,
    couple: `Gracias por hacerme un hueco en su día en París. Fue un verdadero placer hacer estas fotos con ustedes, y elegí cada imagen con cuidado.

Ojalá estas fotos les recuerden ese momento, y que una o dos terminen enmarcadas en casa.`,
    proposal: `¡Muchísimas felicidades a ustedes dos! Una pedida no se repite, así que gracias por confiarme ese momento. Me alegró mucho estar ahí para verlo.

Ojalá estas fotos les recuerden durante mucho tiempo lo que sintieron en ese instante.`,
    honeymoon: `¡Felicidades por su boda! Gracias por dedicar un poco de su luna de miel a esta sesión. Siempre es un placer fotografiar a dos personas que acaban de darse el sí.

Ojalá estas fotos encuentren su sitio junto a las de la boda, y que las vuelvan a mirar en cada aniversario.`,
    family: `Gracias por esta sesión en familia. Fue un placer pasar este rato con ustedes en París, y me aseguré de que cada uno tuviera su lugar en las fotos.

Ojalá les saquen una sonrisa durante mucho tiempo, y que una de ellas termine en un marco en casa.`,
    friends: `Gracias por este buen rato en París. Me fijé en que cada uno saliera favorecido en las fotos. Por supuesto, pueden compartirlas entre ustedes, para eso están.

Ojalá les recuerden este día con una sonrisa, cada vez que las miren.`,
    birthday: `¡Feliz cumpleaños otra vez! Gracias por elegir pasar un rato de tu día conmigo por las calles de París. Me alegró formar parte de él.

Ojalá estas fotos te lleven de vuelta a ese día cada vez que las mires.`,
  },
  it: {
    solo: `Grazie per quella passeggiata a Parigi. Posare davanti a una macchina fotografica non è mai facile, eppure hai trovato subito il tuo ritmo. Ho cercato le angolazioni e la luce che ti valorizzavano di più.

Spero che ti divertirai a guardare queste foto quanto io mi sono divertito a scattarle.`,
    couple: `Grazie per avermi fatto un po' di posto nella vostra giornata a Parigi. È stato un vero piacere fotografarvi insieme, e ho scelto ogni immagine con cura.

Spero che queste foto vi riportino a quel momento, e che una o due finiscano incorniciate a casa vostra.`,
    proposal: `Congratulazioni a voi due! Una proposta non si ripete, quindi grazie per avermi affidato quel momento. Sono stato felice di esserci.

Spero che queste foto vi ricordino a lungo quello che avete provato in quell'istante.`,
    honeymoon: `Congratulazioni per il matrimonio! Grazie per aver dedicato un po' della vostra luna di miele a questo servizio. È sempre un piacere fotografare due persone che si sono appena dette sì.

Spero che queste foto trovino posto accanto a quelle del matrimonio, e che le riguardiate a ogni anniversario.`,
    family: `Grazie per questo servizio in famiglia. È stato un piacere passare questo momento con voi a Parigi, e ho fatto in modo che ognuno avesse il suo posto nelle foto.

Spero che vi facciano sorridere a lungo, e che una di loro finisca in una cornice a casa.`,
    friends: `Grazie per il bel momento passato insieme a Parigi. Ho fatto attenzione che ognuno venisse bene nelle foto. Potete naturalmente condividerle tra voi, sono fatte apposta.

Spero che vi ricordino questa giornata con un sorriso, ogni volta che le guardate.`,
    birthday: `Ancora buon compleanno! Grazie per aver scelto di passare un momento della tua giornata con me per le strade di Parigi. Sono stato contento di farne parte.

Spero che queste foto ti riportino a quel giorno ogni volta che le guardi.`,
  },
  de: {
    solo: `vielen Dank für diesen Spaziergang durch Paris. Vor einer Kamera zu posieren ist nie ganz einfach, und trotzdem haben Sie sehr schnell Ihren Rhythmus gefunden. Ich habe nach den Blickwinkeln und dem Licht gesucht, die Sie am besten zur Geltung bringen.

Ich hoffe, Sie haben beim Anschauen dieser Fotos so viel Freude wie ich beim Fotografieren.`,
    couple: `vielen Dank, dass Sie mir an Ihrem Tag in Paris ein wenig Platz gemacht haben. Es war eine echte Freude, Sie zusammen zu fotografieren, und ich habe jedes Bild mit Sorgfalt ausgewählt.

Ich hoffe, diese Fotos bringen Sie zurück zu diesem Moment, und ein oder zwei davon landen gerahmt bei Ihnen zu Hause.`,
    proposal: `herzlichen Glückwunsch an Sie beide! Einen Antrag gibt es nur einmal, deshalb danke, dass Sie mir diesen Moment anvertraut haben. Ich habe mich sehr gefreut, dabei zu sein.

Ich hoffe, diese Fotos erinnern Sie noch lange daran, was Sie in diesem Augenblick gefühlt haben.`,
    honeymoon: `herzlichen Glückwunsch zur Hochzeit! Danke, dass Sie sich in Ihren Flitterwochen etwas Zeit für dieses Shooting genommen haben. Es ist immer schön, zwei Menschen zu fotografieren, die sich gerade das Jawort gegeben haben.

Ich hoffe, diese Fotos bekommen einen Platz neben Ihren Hochzeitsbildern und Sie holen sie an jedem Hochzeitstag wieder hervor.`,
    family: `vielen Dank für dieses Familienshooting. Es war schön, diese Zeit mit Ihnen in Paris zu verbringen, und ich habe darauf geachtet, dass jeder seinen Platz auf den Fotos hat.

Ich hoffe, sie bringen Sie noch lange zum Lächeln und eines davon landet in einem Rahmen bei Ihnen zu Hause.`,
    friends: `vielen Dank für die schöne gemeinsame Zeit in Paris. Ich habe darauf geachtet, dass jeder auf den Fotos gut aussieht. Sie können sie natürlich untereinander teilen, dafür sind sie da.

Ich hoffe, sie erinnern Sie mit einem Lächeln an diesen Tag, jedes Mal wenn Sie sie anschauen.`,
    birthday: `noch einmal alles Gute zum Geburtstag! Danke, dass Sie einen Teil Ihres Tages mit mir in den Straßen von Paris verbracht haben. Ich habe mich gefreut, dabei zu sein.

Ich hoffe, diese Fotos bringen Sie jedes Mal zurück zu diesem Tag, wenn Sie sie anschauen.`,
  },
  pt: {
    solo: `Obrigado por aquele passeio por Paris. Posar diante de uma câmera nunca é fácil, e mesmo assim você se soltou muito rápido. Procurei os ângulos e a luz que mais valorizavam você.

Espero que você tenha tanto prazer em ver estas fotos quanto eu tive em tirá-las.`,
    couple: `Obrigado por abrirem um espacinho para mim no dia de vocês em Paris. Foi um prazer de verdade fazer estas fotos com vocês, e escolhi cada imagem com carinho.

Espero que estas fotos levem vocês de volta a esse momento, e que uma ou duas acabem num porta-retratos em casa.`,
    proposal: `Parabéns a vocês! Um pedido não se repete, então obrigado por me confiarem esse momento. Fiquei feliz de estar lá para ver.

Espero que estas fotos lembrem vocês, por muito tempo, do que sentiram naquele instante.`,
    honeymoon: `Parabéns pelo casamento! Obrigado por reservarem um pouco da lua de mel para esta sessão. É sempre um prazer fotografar duas pessoas que acabaram de dizer sim.

Espero que estas fotos ganhem um lugar ao lado das do casamento, e que vocês voltem a vê-las a cada aniversário.`,
    family: `Obrigado por esta sessão em família. Foi um prazer passar este momento com vocês em Paris, e cuidei para que cada um tivesse o seu lugar nas fotos.

Espero que elas façam vocês sorrirem por muito tempo, e que uma delas acabe num porta-retratos em casa.`,
    friends: `Obrigado pelo ótimo momento em Paris. Prestei atenção para que cada um saísse bem nas fotos. Vocês podem, claro, compartilhar as fotos entre vocês, elas foram feitas para isso.

Espero que elas lembrem vocês deste dia com um sorriso, sempre que olharem para elas.`,
    birthday: `Feliz aniversário mais uma vez! Obrigado por escolher passar um momento do seu dia comigo pelas ruas de Paris. Fiquei feliz de fazer parte dele.

Espero que estas fotos levem você de volta a esse dia sempre que olhar para elas.`,
  },
}

// The letter of a session type: the text chosen in the settings when there is
// one, otherwise the built-in text, between the greeting and the closing.
export function letterFor(lang: Lang, type: SessionType, name: string, standard?: string | null): string {
  return `${GREETING[lang](name.trim())}\n\n${standard?.trim() || LETTERS[lang][type]}\n\n${CLOSING[lang]}`
}

// Removes a typed signature at the end of a custom letter, since the page adds
// the handwritten one.
export function letterBody(text: string): string {
  return text.replace(/\n+\s*Yassir\s*$/i, '').trimEnd()
}

// Message Yassir copies into WhatsApp to send the link.
export function whatsappMessage(lang: Lang, name: string, url: string, until: string): string {
  const n = name.trim()
  const m: Record<Lang, string> = {
    en: `Hey${n ? ` ${n}` : ''},\n\nYour photos are ready 🎉\n\nYou can view and download them here: ${url}\n\nThere are plenty of shots from different angles, so you have lots to choose from!\n\nThe link stays open for 7 days, until ${until}.\n\nI hope you love them 😄`,
    fr: `Hello${n ? ` ${n}` : ''},\n\nVos photos sont prêtes 🎉\n\nVous pouvez les voir et les télécharger ici : ${url}\n\nIl y a plein de photos sous différents angles, vous avez largement de quoi choisir !\n\nLe lien reste ouvert 7 jours, jusqu'au ${until}.\n\nJ'espère qu'elles vous plairont 😄`,
    es: `¡Hola${n ? `, ${n}` : ''}!\n\nTus fotos ya están listas 🎉\n\nPuedes verlas y descargarlas aquí: ${url}\n\nHay muchísimas fotos desde distintos ángulos, ¡así que tienes mucho donde elegir!\n\nEl enlace estará abierto 7 días, hasta el ${until}.\n\nEspero que te encanten 😄`,
    it: `Ciao${n ? ` ${n}` : ''},\n\nLe tue foto sono pronte 🎉\n\nPuoi vederle e scaricarle qui: ${url}\n\nCi sono tantissimi scatti da angolazioni diverse, quindi hai l'imbarazzo della scelta!\n\nIl link resta attivo per 7 giorni, fino al ${until}.\n\nSpero che ti piacciano 😄`,
    de: `Hallo${n ? ` ${n}` : ''},\n\nIhre Fotos sind fertig 🎉\n\nHier können Sie sie ansehen und herunterladen: ${url}\n\nEs gibt viele Aufnahmen aus verschiedenen Blickwinkeln, Sie haben also reichlich Auswahl!\n\nDer Link ist 7 Tage lang aktiv, bis zum ${until}.\n\nIch hoffe, sie gefallen Ihnen 😄`,
    pt: `Oi${n ? `, ${n}` : ''}!\n\nSuas fotos estão prontas 🎉\n\nVocê pode ver e baixar aqui: ${url}\n\nTem muitas fotos de ângulos diferentes, então você tem bastante para escolher!\n\nO link fica aberto por 7 dias, até ${until}.\n\nEspero que você ame 😄`,
  }
  return m[lang]
}

export function formatDate(lang: Lang, ms: number): string {
  return firstOfMonth(lang, new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(ms))
}

// With the weekday: "vendredi 18 décembre", for the dates the client waits for.
export function formatDay(lang: Lang, ms: number): string {
  return firstOfMonth(lang, new Intl.DateTimeFormat(lang, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }).format(ms))
}

// French writes the first day of a month "1er" ("1er février").
export function firstOfMonth(lang: Lang, date: string): string {
  return lang === 'fr' ? date.replace(/(^|\s)1(?=\s)/, '$11er') : date
}
