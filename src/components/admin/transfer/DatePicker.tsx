'use client'

// Calendar of the delivery admin (session date, date filter of the list).
// Replaces the browser's own date picker: big days, Monday first, French
// month names, "Today" in one tap, and a dot on the days that have a delivery.
import { useEffect, useMemo, useRef, useState } from 'react'

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']
const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

function iso(y: number, m: number, d: number): string {
  return `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function parse(value: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  return match ? { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) } : null
}

// Today in the admin's own time zone (not UTC), as YYYY-MM-DD.
export function todayIso(): string {
  const now = new Date()
  return iso(now.getFullYear(), now.getMonth(), now.getDate())
}

// "13 décembre 2026", "1er mars".
export function formatIsoDay(value: string, withYear = true): string {
  const p = parse(value)
  if (!p) return ''
  return `${p.d === 1 ? '1er' : p.d} ${MONTHS[p.m]}${withYear ? ` ${p.y}` : ''}`
}

function Chevron({ dir }: { dir: 'left' | 'right' | 'down' }) {
  const d = dir === 'left' ? 'M15 18l-6-6 6-6' : dir === 'right' ? 'M9 18l6-6-6-6' : 'M6 9l6 6 6-6'
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

interface Props {
  value: string // YYYY-MM-DD, or '' when empty
  onChange: (value: string) => void
  placeholder?: string
  clearable?: boolean
  marked?: Set<string> // days shown with a dot
  align?: 'left' | 'right'
  disabled?: boolean
}

export default function DatePicker({ value, onChange, placeholder = 'Choisir une date', clearable = false, marked, align = 'left', disabled }: Props) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => {
    const p = parse(value) ?? parse(todayIso())!
    return { y: p.y, m: p.m }
  })
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const toggle = () => {
    if (!open) {
      // Opens on the month of the chosen date, or on the current month.
      const p = parse(value) ?? parse(todayIso())!
      setView({ y: p.y, m: p.m })
    }
    setOpen((o) => !o)
  }

  const move = (delta: number) =>
    setView((v) => {
      const m = v.m + delta
      return { y: v.y + Math.floor(m / 12), m: ((m % 12) + 12) % 12 }
    })

  const pick = (next: string) => {
    onChange(next)
    setOpen(false)
  }

  // Always 6 rows, so the calendar keeps the same height from month to month.
  const cells = useMemo(() => {
    const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7
    const days = new Date(view.y, view.m + 1, 0).getDate()
    return Array.from({ length: 42 }, (_, i) => {
      const d = i - offset + 1
      return d >= 1 && d <= days ? d : null
    })
  }, [view])

  const today = todayIso()

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex min-h-[46px] w-full items-center gap-2.5 rounded-[12px] border bg-white px-3 text-left text-[15px] font-normal outline-none transition-colors disabled:opacity-50 ${
          open ? 'border-[rgb(17,17,19)]' : 'border-[rgb(222,225,231)] hover:border-[rgb(190,195,204)]'
        }`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="shrink-0 text-[rgb(107,114,128)]" aria-hidden="true">
          <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
          <path strokeLinecap="round" d="M3.5 10h17M8 3v4M16 3v4" />
        </svg>
        <span className={`min-w-0 flex-1 truncate ${value ? 'text-[rgb(17,17,19)]' : 'text-[rgb(140,146,156)]'}`}>{value ? formatIsoDay(value) : placeholder}</span>
        <span className={`shrink-0 text-[rgb(140,146,156)] ${clearable && value ? 'invisible' : ''}`}>
          <Chevron dir="down" />
        </span>
      </button>
      {clearable && value && !disabled && (
        <button
          type="button"
          aria-label="Retirer le filtre de date"
          onClick={() => {
            onChange('')
            setOpen(false)
          }}
          className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-[rgb(107,114,128)] transition-colors hover:bg-[rgb(244,245,248)] hover:text-[rgb(17,17,19)]"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="Choisir une date"
          className={`absolute top-full z-40 mt-2 w-[304px] max-w-[calc(100vw-32px)] rounded-[20px] border border-[rgb(236,238,242)] bg-white p-3 shadow-[0_20px_50px_-14px_rgba(16,24,40,0.28)] ${
            align === 'right' ? 'adm-pop-in-right right-0' : 'adm-pop-in left-0'
          }`}
        >
          <div className="flex items-center justify-between pb-1 pl-2">
            <span className="text-[15px] font-semibold text-[rgb(17,17,19)] first-letter:uppercase">
              {MONTHS[view.m]} {view.y}
            </span>
            <div className="flex">
              <button type="button" aria-label="Mois précédent" onClick={() => move(-1)} className="flex h-10 w-10 items-center justify-center rounded-full text-[rgb(17,17,19)] hover:bg-[rgb(244,245,248)]">
                <Chevron dir="left" />
              </button>
              <button type="button" aria-label="Mois suivant" onClick={() => move(1)} className="flex h-10 w-10 items-center justify-center rounded-full text-[rgb(17,17,19)] hover:bg-[rgb(244,245,248)]">
                <Chevron dir="right" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 text-center text-[12px] font-medium text-[rgb(140,146,156)]">
            {WEEKDAYS.map((w, i) => (
              <span key={i} className="py-1.5">
                {w}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((d, i) => {
              if (d === null) return <span key={i} className="h-10" />
              const day = iso(view.y, view.m, d)
              const isOn = day === value
              const isToday = day === today
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => pick(day)}
                  aria-pressed={isOn}
                  aria-label={formatIsoDay(day)}
                  className={`relative mx-auto flex h-10 w-10 items-center justify-center rounded-full text-[14px] tabular-nums transition-colors duration-150 ${
                    isOn
                      ? 'bg-[rgb(17,17,19)] font-semibold text-white'
                      : isToday
                        ? 'font-semibold text-[rgb(21,128,61)] hover:bg-[rgb(244,245,248)]'
                        : 'text-[rgb(17,17,19)] hover:bg-[rgb(244,245,248)]'
                  }`}
                >
                  {d}
                  {marked?.has(day) && <span className={`absolute bottom-1.5 h-1 w-1 rounded-full ${isOn ? 'bg-white' : 'bg-[rgb(37,211,102)]'}`} aria-hidden="true" />}
                </button>
              )
            })}
          </div>
          <div className="mt-1 flex items-center justify-between border-t border-[rgb(242,243,246)] pt-2">
            <button type="button" onClick={() => pick(today)} className="min-h-[40px] rounded-full px-3 text-[14px] font-medium text-[rgb(17,17,19)] hover:bg-[rgb(244,245,248)]">
              Aujourd’hui
            </button>
            {clearable && value && (
              <button type="button" onClick={() => pick('')} className="min-h-[40px] rounded-full px-3 text-[14px] text-[rgb(107,114,128)] hover:bg-[rgb(244,245,248)]">
                Effacer
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
