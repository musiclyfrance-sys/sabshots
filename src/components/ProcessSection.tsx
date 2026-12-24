'use client'

import { useEffect, useRef, useState } from 'react'

interface ProcessCard {
  title: string
  description: string
}

// Inline SVG icons, one per process card.
const PROCESS_SVG_ICONS = [
  <svg key="plan" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgb(1,1,1)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M9 7h7" />
    <path d="M9 11h5" />
  </svg>,
  <svg key="cam" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgb(1,1,1)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="8" width="20" height="13" rx="2.5" ry="2.5" />
    <path d="M8 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <circle cx="12" cy="14.5" r="3" />
  </svg>,
  <svg key="file" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="rgb(1,1,1)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="12" y1="18" x2="12" y2="12" />
    <polyline points="9 15 12 12 15 15" />
  </svg>,
]

const processCards: ProcessCard[] = [
  { title: 'Plan Your Session', description: 'We choose the spot, the time, and the style that fit your vision.' },
  { title: 'Shoot Across Paris', description: 'We meet on location and capture natural, striking images.' },
  { title: 'Receive Your Photos', description: 'For a photoshoot, all your photos arrive the same day, in your private gallery.' },
]

export default function ProcessSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  // How many steps have been reached (1, 2, or 3). The cards themselves never
  // change colour; only a small numbered marker fills in, in order.
  const [reached, setReached] = useState(1)
  const [reduced, setReduced] = useState(false)

  // Title entrance reveal.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add('is-visible') }),
      { threshold: 0.15, rootMargin: '0px 0px -50px 0px' }
    )
    sectionRef.current?.querySelectorAll('.reveal').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  // Scroll-driven step marker. The three steps fill in order as the row crosses
  // the middle band of the screen. The whole sequence is centred on the
  // comfortable viewing window, so step 3 is always reached while the cards are
  // still clearly in view (never stranded at the very end). Fully reversible:
  // scrolling back up empties the markers in reverse.
  useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    const grid = gridRef.current
    if (!grid) return
    let raf = 0
    const compute = () => {
      raf = 0
      const rect = grid.getBoundingClientRect()
      const vh = window.innerHeight || document.documentElement.clientHeight
      const center = rect.top + rect.height / 2
      // Map the row's vertical centre to a 0..1 progress: 0 as it sits low in
      // the viewport, 1 once it reaches the upper-middle. The band is tight and
      // evenly split so the three steps light up at a steady pace.
      const enter = vh * 0.8
      const exit = vh * 0.32
      const t = (enter - center) / (enter - exit)
      const clamped = t < 0 ? 0 : t > 1 ? 1 : t
      const next = clamped >= 1 ? 3 : 1 + Math.floor(clamped * 3) // 1, 2 or 3
      setReached((prev) => (prev === next ? prev : next))
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(compute) }
    compute()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <section
      ref={sectionRef}
      style={{ margin: 'clamp(56px, 12vw, 100px) 0', padding: '12px', fontFamily: 'Manrope, sans-serif', fontSize: '16px', fontWeight: 400, lineHeight: '22px', color: 'rgb(1, 1, 1)' }}
      className="relative block w-full overflow-visible"
    >
      <div className="flex flex-col items-center justify-center w-full px-2 py-2 relative overflow-visible">
        <div style={{ maxWidth: '1000px', gap: '50px', borderRadius: '40px', padding: '8px' }} className="flex flex-col items-center justify-center w-full overflow-visible">
          {/* Title */}
          <div className="reveal flex flex-col items-center justify-center w-full overflow-visible" style={{ gap: '14px' }}>
            <div style={{ backgroundColor: 'rgb(255, 255, 255)', borderRadius: '26px', padding: '4px 12px', fontSize: '16px', fontWeight: 400, color: 'rgb(1, 1, 1)' }} className="flex flex-row items-center gap-2">
              Process
            </div>
            <h2 style={{ fontSize: 'clamp(26px, 5vw, 32px)', fontWeight: 500, fontFamily: 'Manrope, sans-serif', lineHeight: '1.3', color: 'rgb(1, 1, 1)', maxWidth: '700px' }} className="text-center block">
              How a Session Works
            </h2>
            <p style={{ fontSize: '18px', fontWeight: 300, fontFamily: 'Manrope, sans-serif', lineHeight: '25px', color: 'rgb(124, 124, 124)', maxWidth: '450px' }} className="text-center">
              A simple three-step process, from your first message to your final photos.
            </p>
          </div>

          {/* Steps grid */}
          <div
            ref={gridRef}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '20px', width: '100%', maxWidth: '984px' }}
            className="justify-center items-stretch overflow-visible"
          >
            {processCards.map((card, index) => {
              // The marker for this step is filled once the scroll has reached it.
              const filled = reached >= index + 1
              return (
                <div
                  key={card.title}
                  className="flex flex-col items-start justify-center overflow-visible"
                  style={{
                    gap: '24px',
                    padding: '24px',
                    backgroundColor: 'rgba(252, 253, 255, 0.97)',
                    borderRadius: '34px',
                    border: '1px solid rgb(240, 242, 246)',
                  }}
                >
                  <div className="flex flex-row items-center justify-between w-full">
                    {PROCESS_SVG_ICONS[index]}
                    {/* Step marker: identical size and position in every card.
                        The only thing that changes on scroll is this small disc
                        filling with the step number, in order 1 → 2 → 3. */}
                    <div
                      aria-hidden="true"
                      style={{
                        width: '26px',
                        height: '26px',
                        borderRadius: '999px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: 500,
                        fontFamily: 'Manrope, sans-serif',
                        lineHeight: 1,
                        border: filled ? '1.5px solid rgb(1, 1, 1)' : '1.5px solid rgb(226, 228, 233)',
                        backgroundColor: filled ? 'rgb(1, 1, 1)' : 'transparent',
                        color: filled ? 'rgb(255, 255, 255)' : 'rgb(176, 180, 187)',
                        boxShadow: filled ? '0 6px 16px -7px rgba(1, 1, 1, 0.55)' : '0 0 0 rgba(0, 0, 0, 0)',
                        transform: reduced ? 'none' : filled ? 'scale(1.06)' : 'scale(1)',
                        transition: reduced ? 'none' : 'background-color 0.4s ease, border-color 0.4s ease, color 0.4s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.45s ease',
                      }}
                    >
                      {index + 1}
                    </div>
                  </div>

                  <div style={{ backgroundColor: 'rgb(245, 245, 245)', height: '1px', width: '100%' }} />

                  <div className="flex flex-col items-start justify-center w-full overflow-visible" style={{ gap: '6px' }}>
                    <div style={{ fontSize: '16px', fontWeight: 400, fontFamily: 'Manrope, sans-serif', lineHeight: '22px', color: 'rgb(1, 1, 1)' }}>
                      {card.title}
                    </div>
                    <p style={{ fontSize: '16px', fontWeight: 300, fontFamily: 'Manrope, sans-serif', lineHeight: '22px', color: 'rgb(124, 124, 124)' }}>
                      {card.description}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
