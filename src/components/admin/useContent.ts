'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { adminFetch } from '@/components/admin/admin-fetch'
import { ADMIN_FORMAT, ADMIN_FORMAT_HEADER, type CmsContent } from '@/lib/cms/types'

// The server tags each content document with a version. Sending it back with a
// save lets the server refuse the save when the content changed somewhere else in
// the meantime (another tab, another device), instead of silently overwriting it.
const VERSION_HEADER = 'x-content-version'

// Loads the CMS content into the admin UI and saves it back. A single source of
// truth: the whole content document is fetched, edited in state, and PUT back.
export function useContent() {
  const [content, setContent] = useState<CmsContent | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const version = useRef<string | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const pending = useRef(0)

  useEffect(() => {
    let alive = true
    fetch('/api/admin/content', { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error('Chargement impossible')
        if (alive) version.current = r.headers.get(VERSION_HEADER)
        return r.json()
      })
      .then((d: CmsContent) => {
        if (alive) {
          setContent(d)
          setLoading(false)
        }
      })
      .catch(() => {
        if (alive) {
          setError('Chargement impossible')
          setLoading(false)
        }
      })
    return () => {
      alive = false
    }
  }, [])

  const doSave = useCallback(async (next: CmsContent): Promise<boolean> => {
    try {
      const r = await adminFetch('/api/admin/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          [ADMIN_FORMAT_HEADER]: ADMIN_FORMAT,
          ...(version.current ? { [VERSION_HEADER]: version.current } : {}),
        },
        body: JSON.stringify(next),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.error || 'Enregistrement impossible')
      // Keep the new version, so the next save from this page is accepted too.
      if (typeof d.version === 'string') version.current = d.version
      // The server says saved but possibly not refreshed: show it, without alarm.
      setNotice(typeof d.warning === 'string' ? d.warning : '')
      setContent(next)
      return true
    } catch (e) {
      setError((e as Error).message)
      return false
    }
  }, [])

  // Saves from one tab run one after the other, each carrying the version the
  // previous one returned, so two quick clicks never collide with each other.
  const save = useCallback(async (next: CmsContent): Promise<boolean> => {
    setSaving(true)
    setError('')
    pending.current += 1
    const task = queue.current.then(() => doSave(next), () => doSave(next))
    queue.current = task
    try {
      return await task
    } finally {
      pending.current -= 1
      if (pending.current === 0) setSaving(false)
    }
  }, [doSave])

  return { content, setContent, loading, saving, error, notice, save }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}
