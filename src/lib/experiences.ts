// Paris photoshoot experiences: one keyword-targeted landing page per
// location or theme. Content is static and unique per page; the gallery pulls
// photos from the linked CMS album when galleryAlbumSlug is set (editable in
// the admin), and falls back to the curated galleryPhotos list otherwise.
// Generated from the reviewed content batch of 2026-07; edit freely.

export interface ExperienceLink {
  href: string
  label: string
}

export interface ExperienceSpot {
  title: string
  text: string
}

export interface ExperienceFaqItem {
  question: string
  answer: string
}

export interface ExperiencePhoto {
  src: string
  alt: string
}

export interface Experience {
  slug: string
  updatedAt?: string // day its texts last changed (YYYY-MM-DD), told to search engines in the sitemap
  name: string
  cardTagline: string
  badge: string
  h1: string
  titleTag: string
  keyword: string
  metaDescription: string
  heroSubtitle: string
  secondaryCta: ExperienceLink
  introH2: string
  introParagraphs: string[]
  introButtons: ExperienceLink[]
  spotsH2: string
  spots: ExperienceSpot[]
  galleryH2: string
  gallerySubtitle: string
  galleryAlbumSlug?: string
  galleryPhotos?: ExperiencePhoto[]
  faq: ExperienceFaqItem[]
  faqH2?: string // built from the name when absent
  ogImage: string
}

export const EXPERIENCES: Experience[] = [
  {
    "slug": "eiffel-tower-photographer",
    "updatedAt": "2026-12-22",
    "name": "Eiffel Tower",
    "cardTagline": "Trocadero, Bir-Hakeim, and the classic postcard frames.",
    "badge": "Eiffel Tower Sessions",
    "h1": "Paris Photographer at the Eiffel Tower",
    "titleTag": "Your Eiffel Tower Photographer in Paris",
    "keyword": "Eiffel Tower photographer",
    "secondaryCta": {
      "href": "/portfolio/eiffel-tower",
      "label": "See the Eiffel Tower album"
    },
    "galleryAlbumSlug": "eiffel-tower",
    "introButtons": [
      {
        "href": "/portfolio/eiffel-tower",
        "label": "Eiffel Tower album"
      },
      {
        "href": "/blog/when-to-shoot-eiffel-tower",
        "label": "Eiffel Tower photo guide"
      }
    ],
    "ogImage": "/assets/paris-eiffel-tower-photoshoot-01.jpg",
    "metaDescription": "Book an Eiffel Tower photographer in Paris for the Trocadero, Bir-Hakeim and the Seine, with guided posing and all your photos delivered the same day.",
    "heroSubtitle": "The Trocadero esplanade, the arches of Bir-Hakeim, and a relaxed session with a Paris photographer who plans every angle for you.",
    "introH2": "Your Eiffel Tower Photographer in Paris",
    "introParagraphs": [
      "As an Eiffel Tower photographer, I have spent more than ten years learning exactly where the light falls on this monument and which corners the crowds never find. If you want Paris photography that feels calm instead of rushed, this is the session I recommend starting with.",
      "An Eiffel Tower photographer is a local professional who plans your shoot around the monument’s best viewpoints, from the Trocadero esplanade to Pont de Bir-Hakeim and the Champ de Mars. Sessions are built around soft, flattering light, with guided posing throughout and all your photos delivered the same day."
    ],
    "spotsH2": "Where Are the Best Photo Spots at the Eiffel Tower?",
    "spots": [
      {
        "title": "Trocadero Esplanade",
        "text": "The classic full view of the Eiffel Tower, wide open frames and the postcard symmetry everyone wants."
      },
      {
        "title": "Pont de Bir-Hakeim",
        "text": "Steel arches that frame you like a tunnel, with the tower rising between the columns."
      },
      {
        "title": "Rue de l'Universite",
        "text": "A quiet street where the Eiffel Tower fills the gap between Haussmann facades."
      },
      {
        "title": "Champ de Mars",
        "text": "Green lawns and tree-lined alleys, relaxed frames right under the tower."
      },
      {
        "title": "Avenue de New York",
        "text": "The riverside quay across the water, with the Eiffel Tower filling your frame."
      },
      {
        "title": "The Love Lock Bridge",
        "text": "Railings full of padlocks over the Seine, one of the most romantic Eiffel Tower angles."
      }
    ],
    "galleryH2": "Recent Photoshoots at the Eiffel Tower",
    "gallerySubtitle": "A look at real couples, families, and solo travelers I have photographed around the tower at different times of day.",
    "faq": [
      {
        "question": "Where does an Eiffel Tower photoshoot take place?",
        "answer": "We move between two or three viewpoints close together, like the Trocadero esplanade, Pont de Bir-Hakeim, and the Seine quays. I plan the route in advance, so the session flows without wasted walking."
      },
      {
        "question": "Will other visitors appear in our photos?",
        "answer": "The famous viewpoints attract people, and part of my work is making them disappear: tighter framing, clean angles, and a little patience. I also know the corners around the tower that stay calm."
      },
      {
        "question": "How do I book an Eiffel Tower photographer?",
        "answer": "Write to me on WhatsApp with your travel dates and your ideas. We choose the moment together, I build the route, and everything is confirmed in a few messages, in English, French, Spanish, or Arabic."
      },
      {
        "question": "Do you photograph couples, families, and solo travelers at the tower?",
        "answer": "Yes, all of them. I adapt the posing and the pace to whoever is in front of the lens, from proposals and anniversaries to family trips and solo portraits. Kids are always welcome on set."
      }
    ]
  },
  {
    "slug": "louvre-photoshoot",
    "updatedAt": "2026-12-24",
    "name": "The Louvre",
    "cardTagline": "The pyramid, the Cour Carree, and golden reflections.",
    "badge": "Louvre Photoshoot",
    "h1": "Paris Photographer at the Louvre",
    "titleTag": "Paris Photographer at the Louvre Museum",
    "keyword": "Louvre photoshoot",
    "secondaryCta": {
      "href": "/portfolio",
      "label": "View Portfolio"
    },
    "galleryAlbumSlug": "louvre",
    "galleryPhotos": [
      {
        "src": "/assets/paris-instagrammable-photoshoot-02.jpg",
        "alt": "Woman beside the glowing Louvre Pyramid at golden sunset, an aesthetic instagrammable Paris photo spot by SabShots"
      },
      {
        "src": "/assets/paris-street-lifestyle-photoshoot-14.jpg",
        "alt": "Woman in a black tailored suit leaning on the Louvre pyramid glass in Paris, editorial fashion photography by SabShots"
      },
      {
        "src": "/assets/paris-street-lifestyle-photoshoot-04.jpg",
        "alt": "Child watching a giant soap bubble float over the Louvre courtyard in Paris, candid street photography by SabShots"
      },
      {
        "src": "/assets/paris-instagrammable-photoshoot-17.jpg",
        "alt": "Woman on a green chair by a fountain in the Palais-Royal garden, an instagrammable Paris classic by SabShots"
      }
    ],
    "introButtons": [
      {
        "href": "/portfolio/instagrammable-paris",
        "label": "See the aesthetic album"
      },
      {
        "href": "/blog/louvre-photo-spots",
        "label": "Louvre photo spots guide"
      }
    ],
    "ogImage": "/assets/paris-instagrammable-photoshoot-02.jpg",
    "metaDescription": "Book a Louvre photoshoot with a private photographer in Paris: an outdoor session around the palace and its glass pyramid, with every spot explained beforehand.",
    "heroSubtitle": "I offer private Paris photography sessions around the Louvre, with the palace and its glass pyramid as your backdrop, and I explain the possible spots before we meet.",
    "introH2": "A Louvre photoshoot planned around the light",
    "introParagraphs": [
      "A Louvre photoshoot gives you the most iconic backdrop in the city without the stress of figuring it out alone. I am Yassir, a private Paris photographer, and for more than ten years I have guided travelers around the pyramid, the courtyards, and the quiet corners most visitors walk right past. You show up, and I handle everything else.",
      "A Louvre photoshoot is a private outdoor photo session around the Louvre in Paris, with the palace, its glass pyramid, and the neighboring arcades as backdrops. Professional shoots at the Louvre itself require an authorization from the museum, so my sessions take place around it, and I explain the possible spots on WhatsApp before we meet."
    ],
    "spotsH2": "Where are the best photo spots at the Louvre?",
    "spots": [
      {
        "title": "The Glass Pyramid",
        "text": "The icon itself, glass and reflections all around, and a backdrop everyone recognises in a second."
      },
      {
        "title": "Cour Carree",
        "text": "An enclosed stone courtyard with soft, even light and surprisingly few people."
      },
      {
        "title": "The Stone Arcades",
        "text": "Repeating arches that frame you naturally and keep gentle shade in every season."
      },
      {
        "title": "The Louvre Colonnade",
        "text": "The monumental east facade, classical columns and clean lines for elegant frames."
      },
      {
        "title": "Palais-Royal Buren Columns",
        "text": "Two minutes away, graphic striped columns for playful and modern shots."
      },
      {
        "title": "Jardin du Palais-Royal",
        "text": "A manicured garden, fountain and the famous green chairs for relaxed candid frames."
      }
    ],
    "galleryH2": "Recent photo sessions at the Louvre",
    "gallerySubtitle": "Sessions around the pyramid, the courtyards, and the arcades, in every season and every light.",
    "faq": [
      {
        "question": "Do I need a ticket or a permit for a photoshoot at the Louvre?",
        "answer": "You do not need a ticket, because the session stays outdoors. Professional shoots at the Louvre itself require an authorization from the museum, so my sessions take place around it, with the palace and its pyramid as your backdrop. I explain the possible spots on WhatsApp before we meet, so you know what to expect."
      },
      {
        "question": "Is the Louvre too crowded for a photoshoot?",
        "answer": "The pyramid plaza can be lively, but the Louvre is vast and most visitors gather in one place. A few steps away, under the arcades or in the quieter corners around the palace, the crowd is gone from your frame."
      },
      {
        "question": "How do I book a Louvre photo session?",
        "answer": "Booking happens over WhatsApp, and I reply fast. Tell me your dates and the moments you want to capture, and I will build the session around them. I work in English, French, Arabic, and Spanish, so we can plan everything in the language you prefer."
      },
      {
        "question": "How soon will I get my edited photos?",
        "answer": "You receive all the photos from your session the same day, so you can post your favorites while you are still traveling. If you add professional editing, the edited photos follow within the next 24 hours."
      }
    ]
  },
  {
    "slug": "arc-de-triomphe-photoshoot",
    "updatedAt": "2026-12-12",
    "name": "Arc de Triomphe",
    "cardTagline": "The Etoile, the Champs-Elysees, and monumental frames.",
    "badge": "Arc de Triomphe Sessions",
    "h1": "Paris Photographer at the Arc de Triomphe",
    "titleTag": "Arc de Triomphe Photoshoot on the Champs-Elysees",
    "keyword": "Arc de Triomphe photoshoot",
    "secondaryCta": {
      "href": "/portfolio",
      "label": "View Portfolio"
    },
    "galleryAlbumSlug": "arc-de-triomphe",
    "galleryPhotos": [
      {
        "src": "https://media.sabshots.com/street-photography/1781185465968-x1q8cp.jpg",
        "alt": "Man in a brown leather jacket posing at the Arc de Triomphe, Paris street style photography by SabShots"
      },
      {
        "src": "https://media.sabshots.com/instagrammable-paris/1781186919749-vvufel.jpg",
        "alt": "Woman in black leaning on a lamppost at the Arc de Triomphe, an instagrammable Paris moment by SabShots"
      },
      {
        "src": "/assets/paris-couple-photoshoot-06.jpg",
        "alt": "Elegant couple holding hands along a grand Haussmann avenue in Paris by SabShots"
      }
    ],
    "introButtons": [
      {
        "href": "/portfolio/instagrammable-paris",
        "label": "See the album"
      },
      {
        "href": "/blog/arc-de-triomphe-photo-spots",
        "label": "Arc photo spots guide"
      }
    ],
    "ogImage": "https://media.sabshots.com/street-photography/1781185465968-x1q8cp.jpg",
    "metaDescription": "Book an Arc de Triomphe photoshoot with a private Paris photographer, from the top of the Champs-Elysees to the grand avenues of the Place de l'Etoile.",
    "heroSubtitle": "The most monumental backdrop in Paris, the Champs-Elysees at your feet, and a photographer who knows every clean angle of the Etoile.",
    "introH2": "An Arc de Triomphe Photoshoot Above the Champs-Elysees",
    "introParagraphs": [
      "An Arc de Triomphe photoshoot puts the grandest monument in Paris behind you, with the Champs-Elysees rolling away at your feet. I am Yassir, a Paris photographer, and around the Place de l’Etoile I know exactly where to stand so the traffic disappears and the carved stone fills your frame.",
      "An Arc de Triomphe photoshoot is a private photo session around the Place de l’Etoile and the top of the Champs-Elysees, using the monument’s carved facades, the avenue perspectives, and the elegant streets of the 8th arrondissement. The scale of the setting gives your portraits a grand, cinematic character."
    ],
    "spotsH2": "Where Are the Best Photo Spots at the Arc de Triomphe?",
    "spots": [
      {
        "title": "Facing the Arc",
        "text": "The full monument behind you, carved stone and a scale that reads instantly."
      },
      {
        "title": "Champs-Elysees Perspective",
        "text": "The most famous avenue in the world stretching toward the Arc behind you."
      },
      {
        "title": "The Etoile Avenues",
        "text": "Twelve grand avenues radiate from the Arc, each one a clean Haussmann backdrop."
      },
      {
        "title": "Pedestrian Crossings",
        "text": "Wide crossings where the Arc rises huge in the background of your frame."
      },
      {
        "title": "Cafes and Storefronts",
        "text": "Terraces, awnings and elegant details of the 8th for a chic Parisian scene."
      },
      {
        "title": "Haussmann Facades",
        "text": "Stone balconies and iron railings, refined frames a minute from the monument."
      }
    ],
    "galleryH2": "Arc de Triomphe Photoshoot Gallery",
    "gallerySubtitle": "Real sessions around the Etoile and the Champs-Elysees, shot by SabShots.",
    "faq": [
      {
        "question": "Do we need to go up or inside the Arc de Triomphe?",
        "answer": "No. The strongest frames are shot from around the Etoile and the top of the Champs-Elysees, so no tickets are needed. If you want portraits right at the base, the pedestrian underpass gets us there safely."
      },
      {
        "question": "Is the traffic around the Etoile a problem for photos?",
        "answer": "The roundabout is famous for its traffic, and that energy is part of the scene. I frame from islands and crossings so the cars blur away or vanish entirely, leaving you and the carved stone."
      },
      {
        "question": "Can we combine the Arc de Triomphe with the Champs-Elysees?",
        "answer": "They belong together. We start around the monument, then work down the avenue for storefronts, terraces and perspective shots with the Arc behind you. One session, two icons of Paris."
      },
      {
        "question": "How do I book an Arc de Triomphe photoshoot?",
        "answer": "Send me a WhatsApp message with your dates and ideas. I reply quickly, plan the route around the Etoile with you, and confirm everything in English, French, Spanish or Arabic."
      }
    ]
  },
  {
    "slug": "montmartre-photographer",
    "updatedAt": "2026-12-22",
    "name": "Montmartre",
    "cardTagline": "Cobbled lanes, staircases, and the village charm.",
    "badge": "Montmartre Sessions",
    "h1": "Paris Photographer in Montmartre",
    "titleTag": "Montmartre Photographer for Your Paris Visit",
    "keyword": "Montmartre photographer",
    "secondaryCta": {
      "href": "/portfolio",
      "label": "View Portfolio"
    },
    "galleryAlbumSlug": "montmartre",
    "galleryPhotos": [
      {
        "src": "/assets/paris-couple-photoshoot-07.jpg",
        "alt": "Playful couple touching noses on a stone staircase overlooking the Seine in Paris by SabShots"
      },
      {
        "src": "/assets/paris-street-lifestyle-photoshoot-17.jpg",
        "alt": "Man in a long overcoat leaning in a doorway in golden Paris light, editorial menswear street photography by SabShots"
      },
      {
        "src": "/assets/paris-instagrammable-photoshoot-10.jpg",
        "alt": "Woman in a polka-dot skirt in a historic Parisian courtyard, a chic instagrammable Paris look by SabShots"
      }
    ],
    "introButtons": [
      {
        "href": "/portfolio/instagrammable-paris",
        "label": "See the album"
      },
      {
        "href": "/blog/montmartre-photoshoot",
        "label": "Montmartre photoshoot guide"
      }
    ],
    "ogImage": "/assets/paris-couple-photoshoot-07.jpg",
    "metaDescription": "Book a Montmartre photographer for a private photoshoot in the village's cobbled lanes, ivy facades and staircases, with a route built around calm corners.",
    "heroSubtitle": "I am a Paris photographer who knows Montmartre lane by lane, photographing travelers in its quiet cobbled streets and hidden corners.",
    "introH2": "A Montmartre Photographer Who Knows Every Cobbled Lane",
    "introParagraphs": [
      "Montmartre rewards the photographer who knows it street by street. I have spent more than ten years as a Montmartre photographer, learning which cobbled lane stays calm and which staircase gives the cleanest frame. That knowledge becomes your gallery, a quiet village most visitors only see crowded.",
      "A Montmartre photographer specializes in the hilltop village of northern Paris, photographing travelers among its cobbled lanes, ivy covered facades, staircases, and rooftop views. The village concentrates more distinct backdrops per street than anywhere else in Paris, which makes every session varied without long walks."
    ],
    "spotsH2": "Where Are the Best Photo Spots in Montmartre?",
    "spots": [
      {
        "title": "Rue de l'Abreuvoir",
        "text": "Often called the prettiest street in Paris, a soft curve of pastel facades and ivy."
      },
      {
        "title": "The Montmartre Staircases",
        "text": "Iconic steps and lampposts, depth and leading lines in every frame."
      },
      {
        "title": "La Maison Rose",
        "text": "The famous pink cafe on the corner, a Montmartre postcard in a single frame."
      },
      {
        "title": "The Old Vineyard",
        "text": "The vines of Clos Montmartre, a countryside feel hidden inside Paris."
      },
      {
        "title": "Place du Tertre Side Lanes",
        "text": "The artists’ square energy, photographed from the calmer lanes around it."
      },
      {
        "title": "Rooftop Views Over Paris",
        "text": "The hill opens onto the whole city, layered rooftops stretching behind you."
      }
    ],
    "galleryH2": "Recent Photoshoots in Montmartre",
    "gallerySubtitle": "Engagements, anniversaries, and solo portraits shot between the staircases and the old vineyard.",
    "faq": [
      {
        "question": "Is Montmartre too crowded for photos?",
        "answer": "The main square gets busy, but the village is much larger than most visitors realize. I route sessions through lanes and staircases that stay calm, so your photos feel like a private Montmartre."
      },
      {
        "question": "What should I wear for a Montmartre photoshoot?",
        "answer": "Solid colors and timeless pieces photograph beautifully against the pastel facades and stone streets. Long dresses and coats move well on the staircases, and comfortable shoes matter on the cobbles. Bring one easy change if you want two moods."
      },
      {
        "question": "How do I book a Montmartre photographer?",
        "answer": "Message me on WhatsApp with your travel dates and I will build a village route for your session. We settle the meeting point and any outfit questions in a few messages, in whichever of my four languages suits you."
      },
      {
        "question": "Does a Montmartre session suit couples as much as solo travelers?",
        "answer": "Yes. The staircases and lanes give couples a romantic, film-like backdrop, while solo and creator portraits feed on the colors and textures. Families enjoy it too, since the walking stays gentle."
      }
    ]
  },
  {
    "slug": "sacre-coeur-photoshoot",
    "updatedAt": "2026-12-22",
    "name": "Sacré-Cœur",
    "cardTagline": "The grand steps, all of Paris below.",
    "badge": "Sacré-Cœur Sessions",
    "h1": "Paris Photographer at the Sacré-Cœur",
    "titleTag": "Sacre-Coeur Photoshoot in Montmartre, Paris",
    "keyword": "Sacre-Coeur photoshoot",
    "secondaryCta": {
      "href": "/portfolio",
      "label": "View Portfolio"
    },
    "galleryAlbumSlug": "sacre-coeur",
    "galleryPhotos": [
      {
        "src": "/assets/paris-instagrammable-photoshoot-09.jpg",
        "alt": "Woman smiling in front of the Sacre-Coeur basilica in Montmartre, a charming instagrammable Paris scene by SabShots"
      },
      {
        "src": "/assets/paris-instagrammable-photoshoot-10.jpg",
        "alt": "Woman in a polka-dot skirt in a historic Parisian courtyard, a chic instagrammable Paris look by SabShots"
      },
      {
        "src": "/assets/paris-street-lifestyle-photoshoot-17.jpg",
        "alt": "Man in a long overcoat leaning in a doorway in golden Paris light, editorial menswear street photography by SabShots"
      }
    ],
    "introButtons": [
      {
        "href": "/portfolio/instagrammable-paris",
        "label": "See the album"
      },
      {
        "href": "/blog/sacre-coeur-photo-spots",
        "label": "Sacre-Coeur photo guide"
      }
    ],
    "ogImage": "/assets/paris-instagrammable-photoshoot-09.jpg",
    "metaDescription": "Plan a Sacre-Coeur photoshoot on the grand steps of Montmartre, with the white domes behind you and all of Paris below, guided by a private local photographer.",
    "heroSubtitle": "I photograph you on the grand steps, with the white domes behind you and the whole of Paris at your feet.",
    "introH2": "Your Sacre-Coeur Photoshoot Above the Rooftops of Paris",
    "introParagraphs": [
      "Few backdrops in Paris photography compete with the Sacre-Coeur: white domes above you, the entire city below, and grand steps built like a stage. A Sacre-Coeur photoshoot turns that drama into portraits, and after more than ten years on this hill I know exactly where to stand for every frame.",
      "A Sacre-Coeur photoshoot is a private photo session around the basilica at the top of Montmartre, using the grand steps, the lawns below, and the parvis with its panoramic view over Paris. The setting combines monumental architecture with the widest cityscape in Paris, all within a few steps."
    ],
    "spotsH2": "Where Are the Best Photo Spots at the Sacre-Coeur?",
    "spots": [
      {
        "title": "The Grand Steps",
        "text": "The staircase under the basilica works like a stage, with the domes rising behind you."
      },
      {
        "title": "The White Domes Up Close",
        "text": "Bright stone and Byzantine curves, a backdrop that reads instantly as Paris."
      },
      {
        "title": "The Panoramic Parvis",
        "text": "All of Paris stretches behind you, the widest view in the city."
      },
      {
        "title": "Square Louise Michel Lawns",
        "text": "Green terraces below the basilica, softer frames with the domes above."
      },
      {
        "title": "The Carousel Below",
        "text": "The vintage carousel at the foot of the hill, a playful retro note."
      },
      {
        "title": "The Funicular Side",
        "text": "The quieter flank of the hill, ivy and railings with fewer visitors."
      }
    ],
    "galleryH2": "Recent Sessions at the Sacre-Coeur",
    "gallerySubtitle": "A look at how the steps, the domes, and the skyline photograph across the seasons.",
    "faq": [
      {
        "question": "Do I need a ticket for a Sacre-Coeur photoshoot?",
        "answer": "The basilica is an active place of worship, so the shoot happens entirely outside, on the grand steps, the lawns, and the parvis with its panoramic view. That is where the best frames are anyway, and no ticket is needed to be there."
      },
      {
        "question": "Is a Sacre-Coeur photoshoot physically demanding?",
        "answer": "The hill is real, but the session is not a hike. The funicular can carry us up, and once at the top everything happens within a small area: the steps, the parvis, and the lawns just below."
      },
      {
        "question": "Can we combine the Sacre-Coeur with the Montmartre village?",
        "answer": "They pair naturally. We can start at the basilica and drift into the cobbled lanes, or the reverse. Two moods in one session, monumental views and intimate village streets."
      },
      {
        "question": "How soon will I receive my photos?",
        "answer": "You receive all the photos from your session the same day, so they usually land while you are still in Paris. That leaves time to print one at a souvenir shop or share the view with everyone back home."
      }
    ]
  },
  {
    "slug": "le-marais-photoshoot",
    "updatedAt": "2026-12-22",
    "name": "Le Marais",
    "cardTagline": "Hidden courtyards, ancient doors, and Place des Vosges.",
    "badge": "Le Marais Sessions",
    "h1": "Paris Photographer in Le Marais",
    "titleTag": "Le Marais Photoshoot with a Paris Photographer",
    "keyword": "Le Marais photoshoot",
    "secondaryCta": {
      "href": "/portfolio",
      "label": "View Portfolio"
    },
    "galleryAlbumSlug": "le-marais",
    "galleryPhotos": [
      {
        "src": "/assets/paris-instagrammable-photoshoot-18.jpg",
        "alt": "Woman walking a quiet cobbled Parisian street, an aesthetic instagrammable Marais scene by SabShots"
      },
      {
        "src": "/assets/paris-instagrammable-photoshoot-15.jpg",
        "alt": "Woman beside a grand wooden Parisian door in golden light, an aesthetic instagrammable Paris portrait by SabShots"
      },
      {
        "src": "/assets/paris-street-lifestyle-photoshoot-16.jpg",
        "alt": "Man in a black hooded coat and leather gloves against an ochre Paris wall, moody editorial street style by SabShots"
      }
    ],
    "introButtons": [
      {
        "href": "/portfolio/street-photography",
        "label": "Street style album"
      },
      {
        "href": "/blog/le-marais-photo-spots",
        "label": "Le Marais spots guide"
      }
    ],
    "ogImage": "/assets/paris-instagrammable-photoshoot-18.jpg",
    "metaDescription": "Book a Le Marais photoshoot with a private Paris photographer. Hidden courtyards, Place des Vosges arcades, and all your photos delivered the same day.",
    "heroSubtitle": "I photograph you among hidden courtyards, warm stone, and the arcades of Place des Vosges, at an easy and unhurried pace.",
    "introH2": "A Le Marais photoshoot built around hidden courtyards and warm stone",
    "introParagraphs": [
      "If you want photos that feel like old Paris, a Le Marais photoshoot is hard to beat. I have spent more than ten years doing Paris photography in these narrow medieval streets, and I still find new corners: heavy ancient doors, quiet courtyards, cafe terraces, and the arcades of Place des Vosges, all within a short walk of each other.",
      "A Le Marais photoshoot is a private photo session in the Marais, the historic district on the Right Bank of Paris. Sessions typically move on foot between Place des Vosges, medieval side streets, and hidden courtyards, so you can capture several distinct backdrops, from grand arcades to textured stone walls, within a single session."
    ],
    "spotsH2": "Where are the best photo spots in Le Marais?",
    "spots": [
      {
        "title": "Place des Vosges",
        "text": "Paris's oldest square, pink brick arcades and a formal garden made for portraits."
      },
      {
        "title": "The Hidden Courtyards",
        "text": "Heavy doors open onto private-feeling courtyards of stone and climbing vines."
      },
      {
        "title": "The Medieval Lanes",
        "text": "Narrow crooked streets, the oldest textures in Paris behind you."
      },
      {
        "title": "The Grand Old Doors",
        "text": "Massive carved doors and brass details, instant character in a single frame."
      },
      {
        "title": "Cafe Terraces and Boutiques",
        "text": "Rattan chairs, storefronts and awnings for a lived-in Parisian scene."
      },
      {
        "title": "Village Saint-Paul",
        "text": "A maze of linked courtyards and antique shops, calm and full of charm."
      }
    ],
    "galleryH2": "Recent photos from Le Marais",
    "gallerySubtitle": "A look at real sessions among the arcades, doorways, and quiet lanes that make this district so photogenic.",
    "faq": [
      {
        "question": "What makes Le Marais special for a photoshoot?",
        "answer": "It is the oldest heart of Paris, with courtyards, carved doors, and brick arcades layered street after street. Every few steps the backdrop changes, which gives one session the variety of three locations."
      },
      {
        "question": "Can we really enter the hidden courtyards?",
        "answer": "Many courtyards open to respectful visitors, and I know which ones welcome a quiet photo session. We treat every doorway with care, and the neighborhood stays as calm as we found it."
      },
      {
        "question": "How do I book a Le Marais photoshoot?",
        "answer": "Send me a WhatsApp message with your travel dates and the mood you want. I will map a route through the squares and courtyards, and we can plan everything in English, French, Spanish, or Arabic."
      },
      {
        "question": "How many locations can we cover in one session in Le Marais?",
        "answer": "Quite a few, because the Marais is compact and flat. In a single session we can usually photograph at Place des Vosges, a couple of medieval side streets, and one or two doorways or courtyards, all without rushing or long walks between spots."
      }
    ]
  },
  {
    "slug": "instagram-photographer-paris",
    "updatedAt": "2026-12-24",
    "name": "Instagram Friendly",
    "cardTagline": "Feed-ready photos at the city's most aesthetic spots.",
    "badge": "Creator Sessions",
    "h1": "Instagram Photographer in Paris",
    "titleTag": "Instagram Photographer in Paris, Aesthetic Spots",
    "keyword": "Instagram photographer in Paris",
    "secondaryCta": {
      "href": "/portfolio/instagrammable-paris",
      "label": "See the aesthetic album"
    },
    "galleryAlbumSlug": "instagrammable-paris",
    "introButtons": [
      {
        "href": "/portfolio/instagrammable-paris",
        "label": "Instagrammable album"
      },
      {
        "href": "/blog/instagrammable-paris-guide",
        "label": "Instagrammable Paris guide"
      }
    ],
    "ogImage": "/assets/paris-instagrammable-photoshoot-01.jpg",
    "metaDescription": "Book an Instagram photographer in Paris for feed-ready photos: pastel streets, cafe scenes and aesthetic spots, with all your photos delivered the same day.",
    "heroSubtitle": "I photograph creators and travelers who want feed-ready photos: pastel streets, cafe scenes, and aesthetic light. You receive all your photos the same day.",
    "introH2": "An Instagram Photographer in Paris Who Shoots for Your Feed",
    "introParagraphs": [
      "If your camera roll never quite matches the Paris you pictured, that is where I come in. As an Instagram photographer in Paris, I plan every session around backdrops that photograph beautifully together. After more than ten years as a Paris photographer, I know which pastel streets, cafe terraces, and corners catch the light, and I know exactly when to shoot them.",
      "An Instagram photographer in Paris is a photographer who plans sessions specifically for social media: several aesthetic backdrops within a short walk, a mix of posed shots and candid in-between frames, and images cropped and sized for posting. The goal is a set of varied, cohesive photos that look intentional on your feed rather than like one repeated pose."
    ],
    "spotsH2": "Where Are the Best Instagram Photo Spots in Paris?",
    "spots": [
      {
        "title": "Rue Cremieux Pastels",
        "text": "The pastel street every feed knows, colorful house fronts that carry a whole carousel."
      },
      {
        "title": "Cafe Terraces",
        "text": "Rattan chairs, tiny tables and awnings, the classic Paris aesthetic in one scene."
      },
      {
        "title": "Balcony and Rooftop Views",
        "text": "Eiffel Tower skylines from above, the frame that stops the scroll."
      },
      {
        "title": "The Louvre Pyramid",
        "text": "Glass, geometry and reflections, a minimal backdrop that always performs."
      },
      {
        "title": "Covered Passages",
        "text": "Mosaic floors and glass ceilings, warm frames whatever the weather."
      },
      {
        "title": "Pastel Doors and Facades",
        "text": "Painted doors, flower boxes and color-matched walls for outfit shots."
      }
    ],
    "galleryH2": "Instagram Photos From Recent Paris Sessions",
    "gallerySubtitle": "A look at the pastel streets, cafe scenes, and feed-ready frames my clients have posted from Paris.",
    "faq": [
      {
        "question": "What does an Instagram photoshoot in Paris include?",
        "answer": "A session built for variety: two or three aesthetic backdrops close together, a mix of posed and candid frames, and guidance on angles that work vertically. You leave with a full content set, not one lucky shot."
      },
      {
        "question": "Do you help with outfits and color matching?",
        "answer": "Yes. Before the session I advise on colors that pop against Paris stone and pastels, and how to pair each outfit with each backdrop. One main look plus one easy change covers a whole feed refresh."
      },
      {
        "question": "How fast do we get the photos?",
        "answer": "You receive all the photos from your session the same day, in your private gallery. If you add professional editing, the edited photos follow within the next 24 hours. Many clients are still in Paris when the gallery lands, which means you can publish with the city outside your window."
      },
      {
        "question": "How do I book an Instagram photographer in Paris?",
        "answer": "A quick WhatsApp message is all it takes. Share your dates and the kind of feed you are building, and I will map out backdrops, outfits, and timing around the light. No forms and no waiting, just a direct conversation with your photographer."
      }
    ]
  },
  {
    "slug": "couple-photoshoot-paris",
    "updatedAt": "2026-12-22",
    "name": "Couples",
    "cardTagline": "Honeymoons, anniversaries, and love stories across Paris.",
    "badge": "Couple Sessions",
    "h1": "Paris Photographer for Couples",
    "titleTag": "Couple Photoshoot in Paris, Natural and Relaxed",
    "keyword": "couple photoshoot in Paris",
    "secondaryCta": {
      "href": "/portfolio/couples",
      "label": "See real couples"
    },
    "galleryAlbumSlug": "couples",
    "introButtons": [
      {
        "href": "/portfolio/couples",
        "label": "Paris couples album"
      },
      {
        "href": "/blog/what-to-wear-paris-photoshoot",
        "label": "What to wear guide"
      }
    ],
    "ogImage": "/assets/paris-couple-photoshoot-01.jpg",
    "metaDescription": "Book a couple photoshoot in Paris with a local photographer: natural moments, gentle guidance, calm hours, and all your photos delivered the same day.",
    "heroSubtitle": "I photograph couples across Paris at the calm hours, guiding you gently from the first minute, so the photos feel like the two of you.",
    "introH2": "A Couple Photoshoot in Paris Without the Stiff Poses",
    "introParagraphs": [
      "Most couples who plan a couple photoshoot in Paris tell me the same thing: they have no idea how to pose, and they are a little nervous about it. That is exactly where I come in. I am Yassir, and for more than ten years I have photographed couples traveling through Paris, from honeymoons and vacations to anniversary trips, with light guidance that keeps every frame natural.",
      "A couple photoshoot in Paris is a private photo session for two with a local photographer, built around the city's most romantic backdrops. You walk, talk, and laugh together while I guide the posing lightly and frame each spot. Sessions are planned on WhatsApp, timed for calm hours, with all your photos delivered the same day."
    ],
    "spotsH2": "Where Are the Best Couple Photo Spots in Paris?",
    "spots": [
      {
        "title": "Trocadero Esplanade",
        "text": "The classic Eiffel Tower frame for two, with angles that stay calm whatever the hour."
      },
      {
        "title": "Pont de Bir-Hakeim",
        "text": "Steel arches and soft river light, a bridge made for walking hand in hand."
      },
      {
        "title": "The Seine Quays",
        "text": "Stone quays down at the water, calm frames with the river and the bridges behind you."
      },
      {
        "title": "The Carousel by the Eiffel Tower",
        "text": "The old carousel right under the tower, a playful note between the classic frames."
      },
      {
        "title": "Montmartre and Its Staircases",
        "text": "Cobbled lanes and winding steps above the rooftops, a romantic village setting for two."
      },
      {
        "title": "Palais-Royal Gardens",
        "text": "Striped columns and quiet arcades, graphic and elegant frames in a calmer corner of Paris."
      }
    ],
    "galleryH2": "Recent Couple Photoshoots in Paris",
    "gallerySubtitle": "A few of the honeymoons, anniversaries, and everyday love stories I have photographed across the city.",
    "faq": [
      {
        "question": "What if we feel awkward in front of the camera?",
        "answer": "Almost every couple tells me this before we start, and it fades within the first few minutes. Instead of stiff poses, I give you simple things to do together: walking, talking, making each other laugh. You never have to invent anything, and the in-between moments usually become your favorite photos."
      },
      {
        "question": "How do we choose the location and the time of day?",
        "answer": "We plan everything together on WhatsApp before your trip. Tell me the mood you want and when you are free, and I will suggest the spots that fit both, because every hour has its charm and I know the corners that stay quiet. You arrive with a clear plan and simply enjoy the session."
      },
      {
        "question": "What should we wear for a couple photoshoot in Paris?",
        "answer": "Plain, timeless colors photograph well against the stone of Paris, and tones that complement each other, rather than identical outfits, keep the two of you cohesive in every frame. A long dress catches the breeze nicely at the Trocadero, and flat comfortable shoes make the cobbles easy. If you want two different moods, bring one simple change."
      },
      {
        "question": "How long until we receive our photos?",
        "answer": "You receive all the photos from your session the same day, usually while you are still in Paris. If you add professional editing, the edited photos follow within the next 24 hours. If a few frames are urgent for an announcement, tell me on WhatsApp and I will prioritize them."
      },
      {
        "question": "What happens if it rains during our couple photoshoot?",
        "answer": "Light showers in Paris rarely last long, and covered backdrops such as the arches of Bir-Hakeim or the arcades of the Palais-Royal carry the session beautifully. We settle a plan B together on WhatsApp before the day, so a gray forecast changes nothing. Soft cloudy light is actually very flattering for couple portraits."
      }
    ]
  },
  {
    "slug": "family-photoshoot-paris",
    "updatedAt": "2026-12-22",
    "name": "Families",
    "cardTagline": "Short walks, playful kids, and portraits for every generation.",
    "badge": "Family Sessions",
    "h1": "Paris Photographer for Families",
    "titleTag": "Family Photoshoot in Paris with Your Kids",
    "keyword": "family photoshoot in Paris",
    "secondaryCta": {
      "href": "/portfolio/families",
      "label": "See real families"
    },
    "galleryAlbumSlug": "families",
    "introButtons": [
      {
        "href": "/portfolio/families",
        "label": "Family photo album"
      },
      {
        "href": "/blog/what-to-wear-paris-photoshoot",
        "label": "What to wear guide"
      }
    ],
    "ogImage": "/assets/paris-family-photoshoot-cover.jpg",
    "metaDescription": "Book a family photoshoot in Paris at a child-friendly pace: quiet spots, real moments with your kids, and every photo from your session delivered the same day.",
    "heroSubtitle": "I photograph families visiting Paris at a pace built for children, with short walks, playful guided moments, and quiet spots whatever the hour.",
    "introH2": "A Family Photoshoot in Paris at Your Children's Pace",
    "introParagraphs": [
      "A family photoshoot in Paris should feel like a happy morning out, not a chore your kids have to sit through. I am Yassir, a Paris photographer, and for more than ten years I have photographed traveling families here, with short walks, plenty of play, and the patience that comes from knowing children set the rhythm.",
      "A family photoshoot in Paris is a private outdoor photo session for parents, children, and grandparents visiting the city. Everything moves at the children's pace: short walks between nearby spots, breaks whenever someone needs one, and a mix of light guided posing and natural play, so the photos show your family genuinely enjoying Paris."
    ],
    "spotsH2": "Where Are the Best Family Photo Spots in Paris?",
    "spots": [
      {
        "title": "Trocadero Esplanade",
        "text": "The classic Eiffel Tower view, wide and open so the kids can move freely, calm when you know where to stand."
      },
      {
        "title": "The Carousel by the Eiffel Tower",
        "text": "The vintage carousel near the tower, a ride for the children and real laughter in every frame."
      },
      {
        "title": "The Seine Quays",
        "text": "Water, stone, and soft light for a relaxed family walk along the river."
      },
      {
        "title": "Pont de Bir-Hakeim",
        "text": "Steel arches framing the Eiffel Tower, flat and simple to manage with a stroller."
      },
      {
        "title": "Palais-Royal",
        "text": "Graphic striped columns where children love to hop and play while I catch the smiles."
      },
      {
        "title": "Le Marais",
        "text": "Flat cobbled lanes and warm old stone, an easy stroll for grandparents and kids alike."
      }
    ],
    "galleryH2": "Recent Family Photoshoots in Paris",
    "gallerySubtitle": "A look at real families I have photographed around Paris, from playful toddlers to grandparents joining the frame.",
    "faq": [
      {
        "question": "What if my child does not want to pose or has a tantrum?",
        "answer": "That is completely normal, and the session is built for it. I never force poses with children: we play, we walk, and we pause whenever someone needs a break, because the best frames come from those natural moments. If a tantrum happens, we simply wait it out together, and the relaxed pace of the session absorbs it easily."
      },
      {
        "question": "What is the best time of day for a family photoshoot with kids?",
        "answer": "Any time of day can work for a family shoot, because I avoid the crowds and I know spots that stay quiet whatever the hour. What matters most is your children's own rhythm: we plan around naps, meals and their best mood, not the other way around. We settle the exact time together on WhatsApp."
      },
      {
        "question": "What do we do with the stroller and our bags during the shoot?",
        "answer": "They simply stay with us. I plan the session around spots where the stroller and your bags can sit a few steps away, just outside the frame, and we move everything together when we change location. Nothing gets left behind or out of sight."
      },
      {
        "question": "When do we get our photos after the session?",
        "answer": "You receive all the photos from your session the same day. That means you can often look through them together the same evening, before the trip is even over, instead of waiting weeks to relive the day."
      },
      {
        "question": "What if it rains during our family photoshoot?",
        "answer": "Rain in Paris tends to pass quickly, and bridges and arcades give us covered spots to keep shooting while it does. We choose a plan B on WhatsApp in advance, so a gray forecast never has to ruin the morning."
      }
    ]
  },
  {
    "slug": "surprise-proposal-paris",
    "updatedAt": "2026-12-26",
    "name": "Proposals",
    "cardTagline": "As a surprise, or during a normal photoshoot.",
    "badge": "Proposal Sessions",
    "h1": "Paris Proposal Photographer",
    "titleTag": "Paris Proposal Photographer at the Eiffel Tower",
    "keyword": "Paris proposal photographer",
    "secondaryCta": {
      "href": "/portfolio/proposals",
      "label": "See real proposals"
    },
    "galleryAlbumSlug": "proposals",
    "introButtons": [
      {
        "href": "/portfolio/proposals",
        "label": "See real proposals"
      },
      {
        "href": "/blog/how-to-propose-in-paris",
        "label": "How to propose guide"
      }
    ],
    "ogImage": "/assets/paris-proposal-photographer.jpg",
    "metaDescription": "Plan your proposal with Yassir, a Paris proposal photographer. Make it a surprise or propose during a normal photoshoot. All your photos arrive the same day.",
    "heroSubtitle": "Your proposal can be a surprise, or part of a normal photoshoot. Either way, you get all the photos the same day.",
    "introH2": "Meet the Photographer for Your Paris Proposal",
    "introParagraphs": [
      "Hey, I'm Yassir, the Paris proposal photographer behind SabShots. If you want a surprise, I blend in with the tourists until the yes. If you'd rather have a normal couples session, you can propose during the shoot. Tell me on WhatsApp what you have in mind, even if nothing is decided yet.",
      "You message me directly, and I'm the one who shows up with the camera. I've spent more than ten years photographing people in Paris, and I speak English, French, Arabic, and Spanish. My rating on GetYourGuide is 4.9, with more than 480 reviews across all my sessions. Luis, who proposed near the Eiffel Tower at night, wrote about me on Google: \"he was super discreet to keep the surprise safe.\""
    ],
    "spotsH2": "Not Sure Where to Propose in Paris?",
    "spots": [
      {
        "title": "Trocadero Esplanade",
        "text": "This is the classic Eiffel Tower proposal, on a high, wide terrace with the whole tower straight ahead. Once it's dark, the tower sparkles for five minutes at the start of every hour."
      },
      {
        "title": "Avenue de New York",
        "text": "You're right across the Seine from the tower, closer than at Trocadero, and you see it at an angle. The spot is at street level, so it's easy to reach."
      },
      {
        "title": "Port Debilly",
        "text": "Stairs take you down from Avenue de New York to the water, next to the moored boats. You're right by the Seine, with the Eiffel Tower on the other side."
      },
      {
        "title": "Pont de Bir-Hakeim",
        "text": "This bridge has two levels. The metro runs above you, which gives you a roof if it rains. You also get long rows of columns, with the Eiffel Tower to one side."
      },
      {
        "title": "Rue de l'Universite",
        "text": "You turn the corner, and the Eiffel Tower is right there at the end of a cobbled street. It looks huge from here, and the buildings on both sides frame it in your photos."
      },
      {
        "title": "Avenue de Camoens",
        "text": "This short street is a few minutes' walk from Trocadero. It ends at a stone railing above a staircase, with the Eiffel Tower rising between the buildings."
      }
    ],
    "galleryH2": "Real Proposals I Photographed in Paris",
    "gallerySubtitle": "You'll see the question, the first reaction, and a few photos taken after the yes.",
    "faqH2": "Proposal Photoshoot Questions",
    "faq": [
      {
        "question": "Can I propose during a normal photoshoot?",
        "answer": "Yes. We do a couples session like any other, and you ask the question whenever you like. If you tell me your plan in advance on WhatsApp, I'll be ready when it happens. You can tell your partner too, or keep it a secret. It's up to you."
      },
      {
        "question": "Can my proposal be a complete surprise?",
        "answer": "Yes. I'm in place before you two arrive, taking pictures of Paris like everybody else. If your partner sees me, they see one more tourist with a camera, and this city is full of them. To get your partner to the spot, a walk to see the Eiffel Tower is all the excuse you need."
      },
      {
        "question": "I've never been to Paris. Can you help me plan my proposal?",
        "answer": "Yes, we plan the whole proposal together on WhatsApp, even if you don't know Paris at all. Send me your dates and a few words about the two of you, and I'll suggest spots that could suit you."
      },
      {
        "question": "Is the Eiffel Tower too crowded for a proposal?",
        "answer": "No, a proposal facing the Eiffel Tower works even when it's busy, because I know the angles that keep other people out of your photos. The crowd is my problem, not yours. If Trocadero feels like too much, Avenue de New York is another option, closer to the tower."
      },
      {
        "question": "How much does a proposal photographer cost in Paris?",
        "answer": "At SabShots, the price depends on the spot, the time of day, how long you want me there, and the number of people. Instead of a fixed package, I send you a personal quote on WhatsApp within a few hours, before you book anything. All your photos are included. Professional editing and a bouquet of flowers are paid options."
      },
      {
        "question": "I'm nervous. What do I have to do?",
        "answer": "Not much. You ask when you feel ready, and I take care of the photos. For a surprise, I show you ahead of time exactly where to stand, and we agree on a simple signal. You can also send me a photo of the two of you to help me recognize you. Being nervous is normal, so take your time."
      },
      {
        "question": "What if it rains on the day of my proposal?",
        "answer": "Light rain doesn't stop your proposal. We choose a covered plan B in advance, like Pont de Bir-Hakeim, so you already know where to go that day. If it really pours, we simply move everything to another time."
      },
      {
        "question": "What happens after the yes?",
        "answer": "If you'd like, we can take more photos of the two of you. You don't need to know how to pose. I guide you if you want me to, or I give you space if you don't. Family and friends can be there too, and join you for the photos."
      },
      {
        "question": "When do we get the photos, and are they edited?",
        "answer": "You get all the photos the same day, in a private online gallery. Professional editing is a paid option, and the edited photos follow within 24 hours. The gallery doesn't appear on Google, and nothing is published unless you both agree."
      },
      {
        "question": "How far in advance should I book a proposal photographer in Paris?",
        "answer": "Message me as soon as you know your travel dates, and I'll tell you within 24 hours if I'm free. If you're already in Paris and you decide at the last minute, reach out anyway. It's always worth asking."
      }
    ]
  },
  {
    "slug": "wedding-photoshoot-paris",
    "updatedAt": "2026-12-22",
    "name": "Weddings & Elopements",
    "cardTagline": "Chateau ceremonies, rooftop vows, and day-after shoots.",
    "badge": "Wedding Sessions",
    "h1": "Paris Photographer for Your Wedding",
    "titleTag": "Wedding Photoshoot in Paris and Elopements",
    "keyword": "wedding photoshoot in Paris",
    "secondaryCta": {
      "href": "/portfolio/weddings",
      "label": "See the wedding album"
    },
    "galleryAlbumSlug": "weddings",
    "introButtons": [
      {
        "href": "/portfolio/weddings",
        "label": "Paris wedding album"
      },
      {
        "href": "/blog/paris-wedding-photo-ideas",
        "label": "Wedding photo ideas"
      }
    ],
    "ogImage": "/assets/paris-wedding-photoshoot-01.jpg",
    "metaDescription": "Book a wedding photoshoot in Paris with a private photographer for elopements, chateau ceremonies, day-after sessions and timeless couple portraits.",
    "heroSubtitle": "I photograph weddings and elopements across Paris, from chateau ceremonies to rooftop vows, moving between candid moments and timeless portraits.",
    "introH2": "A Wedding Photoshoot in Paris, from Vows to Portraits",
    "introParagraphs": [
      "A wedding photoshoot in Paris deserves more than stiff poses. After more than ten years photographing weddings and elopements here, I move between documentary moments and guided portraits, so your day is fully covered and your gallery still feels like you. Paris does the rest of the work.",
      "A wedding photoshoot in Paris is professional photography coverage of your ceremony, elopement, or day-after session, combining candid documentary moments with a dedicated couple portrait session. Coverage adapts to the shape of your day, from a chateau ceremony to rooftop vows, with edited photos delivered in about a week."
    ],
    "spotsH2": "Where Should You Take Wedding Photos in Paris?",
    "spots": [
      {
        "title": "Chateau Ceremonies",
        "text": "Grand staircases, gardens and stone facades around Paris for the vows."
      },
      {
        "title": "Rooftop Vows with Eiffel View",
        "text": "Intimate terraces above the city, the tower as your witness."
      },
      {
        "title": "Day-After City Session",
        "text": "Your wedding outfits, the streets of Paris, zero timeline pressure."
      },
      {
        "title": "Elopements for Two",
        "text": "Just you two and Paris, I help choose the spots and handle the flow."
      },
      {
        "title": "The Classic Paris Portraits",
        "text": "Bridges, gardens and Haussmann avenues for the frames you will print."
      },
      {
        "title": "The Vintage Car Exit",
        "text": "A classic car, confetti or doves, the cinematic wedding moment."
      }
    ],
    "galleryH2": "Real Weddings and Elopements in Paris",
    "gallerySubtitle": "A selection of ceremonies, rooftop vows, and day-after sessions. Across all my sessions, I have photographed clients from more than 80 nationalities.",
    "faq": [
      {
        "question": "Do you cover full weddings or only couple sessions?",
        "answer": "Both. I move between documentary coverage of the day and a dedicated couple portrait session, and for elopements I also help choose the spots. Tell me the shape of your day and I will build around it."
      },
      {
        "question": "What is a day-after session?",
        "answer": "You put the wedding outfits back on and we shoot across Paris without any timeline pressure: bridges, gardens, avenues. Couples love it because the stress is gone and only the photos remain."
      },
      {
        "question": "Can you photograph our elopement in Paris?",
        "answer": "Yes, elopements are some of my favorite work. Just the two of you and the city: I help pick the setting, guide the flow, and document the vows and the celebration that follows."
      },
      {
        "question": "How do we book a wedding photoshoot in Paris?",
        "answer": "Start the conversation on WhatsApp whenever you are ready. Tell me about your day, from an intimate elopement to a full celebration, and I will shape the coverage around it. We can plan the whole thing in English, French, Spanish, or Arabic."
      }
    ]
  },
  {
    "slug": "event-photographer-paris",
    "updatedAt": "2026-12-22",
    "name": "Nightlife & Events",
    "cardTagline": "Club nights, DJ sets, and parties in their real light.",
    "badge": "Event Coverage",
    "h1": "Paris Photographer for Events and Nightlife",
    "titleTag": "Event Photographer in Paris, Parties and Brands",
    "keyword": "event photographer in Paris",
    "secondaryCta": {
      "href": "/portfolio/nightclubs",
      "label": "See the nightlife album"
    },
    "galleryAlbumSlug": "nightclubs",
    "introButtons": [
      {
        "href": "/portfolio/nightclubs",
        "label": "Nightlife album"
      },
      {
        "href": "/blog/event-photography-tips",
        "label": "Event photo tips guide"
      }
    ],
    "ogImage": "https://media.sabshots.com/crops/1781191892072-78t05j.jpg",
    "metaDescription": "Book an event photographer in Paris for club nights, DJ sets, birthdays, and brand events, with discreet coverage and images shot in the real light of the room.",
    "heroSubtitle": "Discreet Paris photography for club nights, DJ sets, birthdays, and brand events, shot in the real light of the room and delivered fast.",
    "introH2": "An Event Photographer in Paris Who Works With Real Light",
    "introParagraphs": [
      "If you are looking for an event photographer in Paris who feels at home after dark, you are in the right place. I have spent more than ten years covering nights in this city, from packed dance floors to intimate birthday dinners, and my approach to Paris photography is simple: stay discreet, follow the energy, and bring back images that feel like the night itself.",
      "An event photographer in Paris documents club nights, DJ sets, private parties, and brand events as they happen, without staging or interrupting. The work combines low-light technique, fast reactions, and discretion: sharp images of the DJ and the team, wide frames of the dance floor, and detail shots that capture the atmosphere of the room."
    ],
    "spotsH2": "What Do I Capture at Your Event in Paris?",
    "spots": [
      {
        "title": "Club Nights and DJ Sets",
        "text": "The booth, the drop and the crowd, shot in the room's real light."
      },
      {
        "title": "Private Parties",
        "text": "Birthdays and celebrations covered discreetly, guests stay in the moment."
      },
      {
        "title": "Brand and Promo Events",
        "text": "Sharp coverage of the venue, the team and the atmosphere that sells."
      },
      {
        "title": "The Dance Floor",
        "text": "Motion, lasers and energy, the frames that relive the night."
      },
      {
        "title": "Details and Bottle Service",
        "text": "Sparklers, pours and the small scenes that build the story."
      },
      {
        "title": "The Guests",
        "text": "Candid laughter and group shots, everyone gets their frame."
      }
    ],
    "galleryH2": "Recent Event and Nightlife Work",
    "gallerySubtitle": "A selection of frames from club nights, DJ sets, birthdays, and brand events shot across Paris after dark.",
    "faq": [
      {
        "question": "How do you shoot in a dark club without ruining the mood?",
        "answer": "I work with the real light of the room first: LED walls, strobes, lasers, and candles all become part of the image. When I do use flash, it is low-powered and bounced or diffused so it reads as a quick flicker, not an interruption. Guests keep dancing."
      },
      {
        "question": "How fast will we get the photos after the event?",
        "answer": "The delivery time depends on the event, and we agree on it when you book. If your team needs a few key images sooner for social posts, mention it when you book over WhatsApp and we will plan around it."
      },
      {
        "question": "Do you photograph private parties and birthdays, or only club events?",
        "answer": "Both. I cover club nights and DJ sets as well as birthdays, dinners that turn into parties, and private celebrations in apartments, bars, and rented venues. The approach adapts to the setting, but the goal stays the same: discreet coverage that lets your guests enjoy the night."
      },
      {
        "question": "Do we need permission from the venue to have a photographer?",
        "answer": "Most venues in Paris are used to photographers at private and promotional events, but each has its own house rules, so it is worth a quick message to confirm. I am happy to coordinate directly with the venue or the promoter once your booking is set."
      }
    ]
  }
]

export function getExperience(slug: string): Experience | undefined {
  return EXPERIENCES.find((e) => e.slug === slug)
}
