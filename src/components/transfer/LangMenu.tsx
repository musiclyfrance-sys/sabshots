'use client'

// Language picker of the client page: a small menu in the site's style
// instead of the system list.
import { useEffect, useId, useRef, useState } from 'react'
import { LANG_LABELS, LANGS, type Lang } from '@/lib/transfer/config'
import { CheckIcon, ChevronDownIcon } from './icons'

interface Props {
  lang: Lang
  label: string
  onChange: (lang: Lang) => void
}

export default function LangMenu({ lang, label, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        button.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    root.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const moveFocus = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const items = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])
    const i = items.indexOf(document.activeElement as HTMLButtonElement)
    const next = e.key === 'ArrowDown' ? Math.min(items.length - 1, i + 1) : Math.max(0, i - 1)
    items[next]?.focus()
  }

  const choose = (next: Lang) => {
    setOpen(false)
    button.current?.focus()
    if (next !== lang) onChange(next)
  }

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label} : ${LANG_LABELS[lang]}`}
        onClick={() => setOpen((v) => !v)}
        className="tx-press inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[rgb(225,227,232)] bg-white pl-4 pr-3.5 text-[14px] text-[rgb(1,1,1)] hover:border-[rgb(200,204,212)]"
      >
        {LANG_LABELS[lang]}
        <ChevronDownIcon size={14} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          onKeyDown={moveFocus}
          className="tx-menu-in absolute right-0 top-[calc(100%+8px)] z-30 m-0 w-[200px] list-none rounded-[18px] border border-[rgb(236,238,242)] bg-white p-1.5 shadow-[0_16px_40px_-12px_rgba(16,24,40,0.22)]"
        >
          {LANGS.map((l) => (
            <li key={l} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={l === lang}
                onClick={() => choose(l)}
                className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[12px] px-3 text-left text-[15px] text-[rgb(1,1,1)] outline-none hover:bg-[rgb(245,246,249)] focus-visible:bg-[rgb(245,246,249)]"
              >
                {LANG_LABELS[l]}
                {l === lang && <CheckIcon size={16} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
