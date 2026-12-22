import type { FAQItem } from '@/types'

// The full FAQ shown on /faq: six themes, every answer written to stand on its
// own so Google and AI assistants can quote it without the page around it.
export interface FaqGroup {
  title: string
  items: FAQItem[]
}

export const FAQ_GROUPS: FaqGroup[] = [
  {
    title: "Booking a Session",
    items: [
      {
        question: "How do I book a session?",
        answer: "Send me your preferred date and location, and I will confirm availability within 24 hours.",
      },
      {
        question: "What happens after I message you on WhatsApp?",
        answer: "After your first message, everything happens in one WhatsApp conversation. I confirm that your date is available, then we settle the plan together: the location, the meeting time, and how the session will unfold. You also receive your personal quote in the same chat, within a few hours.",
      },
      {
        question: "How far in advance should I book?",
        answer: "The best moment to book is as soon as your travel dates are set, especially for busy periods that fill up first. Even at the last minute, though, a WhatsApp message is always worth it: I check the calendar and tell you within 24 hours whether your date is free.",
      },
      {
        question: "Can I book a session for a group or a special occasion?",
        answer: "Yes, I regularly photograph birthdays, honeymoons, trips with friends, and private events. Mention the occasion in your first WhatsApp message, and we shape the session around it, from the location to the timing.",
      },
      {
        question: "Do you speak my language?",
        answer: "I work with clients from more than 80 nationalities, and I speak English, French, Arabic, and Spanish.",
      },
    ],
  },
  {
    title: "Prices and Quotes",
    items: [
      {
        question: "How much does a photo session in Paris cost?",
        answer: "Every session is quoted individually, because the price depends on the duration, the location, the time of day, and the number of people. Send a message on WhatsApp with your dates and ideas, and you will receive a clear quote within a few hours.",
      },
      {
        question: "Why is there no price list on your website?",
        answer: "Because every session is planned individually, a public price grid would mean very little. I would rather hear what you have in mind and quote that exact session than display numbers that fit nobody. Send your plans over on WhatsApp, and the quote you receive is built for them alone.",
      },
      {
        question: "What makes the price of a session vary?",
        answer: "Four details shape each quote: how long the session lasts, where in Paris it takes place, the time of day, and how many people are in front of the camera. A short solo portrait and a long shoot with a whole family are different jobs, and the quote simply reflects the session you choose.",
      },
    ],
  },
  {
    title: "Planning Your Shoot",
    items: [
      {
        question: "Where in Paris do you shoot?",
        answer: "Anywhere you like, from the Eiffel Tower and Trocadéro to hidden streets and rooftops across the city.",
      },
      {
        question: "What is the best time of day for a photo shoot in Paris?",
        answer: "There is no single best time, because every hour in Paris has its own charm, from quiet mornings to sunset and the city lights at night. My job is to make your time slot work: I avoid the crowds, and I have my own spots that stay empty, so we can shoot at any hour and enjoy the place to ourselves. Tell me on WhatsApp when you are free, and I plan the session around your schedule.",
      },
      {
        question: "How long is a photo session?",
        answer: "It depends on the location you choose and the vision you have. You can set the duration yourself, or I can suggest a few options that fit your shoot.",
      },
      {
        question: "Can we take photos inside the Louvre or Versailles?",
        answer: "To photograph inside the Louvre or Versailles, the museum asks for an authorization. My sessions take place in the surroundings instead, and you lose nothing: the areas around both are magnificent and free to photograph. Tell me on WhatsApp if one of them is on your wish list, and I will plan the day around the most beautiful outdoor views.",
      },
      {
        question: "What should we wear for our photo session?",
        answer: "Keep it simple: solid, timeless colors work best against the backdrops of Paris. When several people are in the pictures, choose tones that go well together instead of identical outfits. Above all, wear comfortable shoes, because the prettiest streets here are paved with cobblestones.",
      },
      {
        question: "What if it rains on the day of our shoot?",
        answer: "If it is light rain and it does not bother us, we simply do the shoot, and Paris under a little drizzle photographs beautifully. If it really pours, we can reschedule the session without any problem. We stay in touch on WhatsApp around the forecast, so you always know the plan.",
      },
    ],
  },
  {
    title: "During the Session",
    items: [
      {
        question: "What if we have never done a photoshoot before?",
        answer: "Feeling a little nervous before a first shoot is completely normal, and you do not need any experience in front of a camera. I guide you through the whole session with simple, easy actions, so there is never a moment where you wonder what to do. The most natural moments always make the best photos, and bringing those out is exactly my job.",
      },
      {
        question: "How do you stay unnoticed during a surprise proposal?",
        answer: "During a surprise proposal, I look like one more visitor photographing Paris, and I blend into the crowd of tourists around you. Your partner has no reason to notice me before the big moment. Everything, from the exact spot to the timing, is arranged with you in advance on WhatsApp, so on the day you can focus on the question itself.",
      },
      {
        question: "Are children welcome at a photo session?",
        answer: "Yes, children are very welcome at my sessions. I adapt the rhythm to them, with short walking distances, breaks whenever they need one, and play instead of fixed poses. When a child is having fun, it shows in the photos, and that is exactly what we are after.",
      },
      {
        question: "Can we bring family or friends to the session?",
        answer: "Yes, you are welcome to bring the people you love along to your session. I photograph families, groups of friends, birthdays, and honeymoons, and a shared shoot often becomes one of the warmest memories of the trip. Just tell me on WhatsApp who is joining, so I can plan the session with your whole group in mind.",
      },
      {
        question: "Do you direct us during the shoot, or can we do our own thing?",
        answer: "It works both ways, and you decide. If you want freedom, I give you plenty of space and capture the real moments as they happen. If you need me to guide you, how to pose, where to look, when to smile or not, of course I do it, from the first photo to the last. You can change the balance at any moment during the session.",
      },
    ],
  },
  {
    title: "Your Photos and Delivery",
    items: [
      {
        question: "When will I receive my photos?",
        answer: "You receive all the photos from your session the same day, in your private online gallery. If you add professional editing, I send the edited photos within the next 24 hours. For bigger sessions, like weddings, I confirm the exact timing when you book.",
      },
      {
        question: "How are the photos delivered?",
        answer: "Your photos arrive in a private online gallery created for your session. The link is impossible to guess and the gallery never appears on Google, so it stays between you and the people you choose to show it to. After a limited time, the gallery is deleted automatically to protect your privacy.",
      },
      {
        question: "Can I get my photos professionally edited?",
        answer: "Yes, professional editing is available as an add-on for any session. You still receive all your photos the same day, and when you take the add-on, I edit the photos myself and send them within the following 24 hours. You can ask for it when you book on WhatsApp, or even after the session.",
      },
      {
        question: "Will my photos stay private?",
        answer: "Yes, your photos stay private. I never publish a photo from a session without asking the people in it for permission first, so nothing of yours will appear anywhere unless you agree. If you would rather keep your gallery entirely to yourself, that is always respected.",
      },
      {
        question: "Do delivery times depend on the type of session?",
        answer: "Delivery times depend on the kind of session you book. Eiffel Tower galleries arrive the same day, Instagram sessions are ready in about three days, and wedding galleries take about one week. For events, we settle the delivery date together when you book.",
      },
    ],
  },
  {
    title: "About SabShots",
    items: [
      {
        question: "How do I choose a photographer in Paris?",
        answer: "Look at three things: real reviews from recent travelers, galleries of real sessions rather than staged portfolios, and how fast you get your photos. On my side, travelers rate my sessions 4.9 with more than 480 reviews on GetYourGuide, the galleries on this site come from real shoots, and you receive all your photos the same day. For a surprise proposal, add one more criterion: a photographer who knows how to stay invisible until the yes.",
      },
      {
        question: "Why do travelers choose SabShots for their Paris photos?",
        answer: "In 2026 alone, 1,070 travelers from 63 countries booked a session with me, and my sessions are rated 4.9 with more than 480 reviews on GetYourGuide. What comes back most often is the relaxed mood, the proposals kept perfectly secret, and all the photos arriving the same day. After more than ten years of photographing Paris, I know how to make a session feel easy, even for people who have never faced a camera.",
      },
      {
        question: "Do you photograph couples and proposals?",
        answer: "Yes, I photograph couples, solo travelers, families, and surprise marriage proposals.",
      },
      {
        question: "Who is the photographer behind SabShots?",
        answer: "SabShots is me, Yassir, a photographer based in Paris. I have been photographing people in this city for more than ten years, and I love that work as much as on day one. From your first message to your finished gallery, you are always talking directly with me.",
      },
      {
        question: "What do your clients say about their sessions?",
        answer: "Travelers have left more than 480 reviews on GetYourGuide, where my sessions hold a 4.9 rating. Behind each of those reviews is a couple, a family, or a solo traveler who trusted me with their memories of Paris. Their words describe the experience better than I could, so take a moment to read a few before you book.",
      },
      {
        question: "Where do your clients come from?",
        answer: "My clients come from all over the world. In 2026 alone, I photographed 1,070 travelers from 63 countries through GetYourGuide. Over the years, people of more than 80 nationalities have stepped in front of my camera in Paris, and that variety is one of the great joys of this work.",
      },
    ],
  },
]
