'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState } from 'react'
import UploadIndicator from './transfer/UploadIndicator'
import { anyActive, forgetDelivery, getLanes } from './transfer/uploadQueue'

const LINKS = [
  { href: '/admin', label: 'Tableau de bord' },
  { href: '/admin/portfolio', label: 'Portfolio' },
  { href: '/admin/experiences', label: 'Expériences' },
  { href: '/admin/blog', label: 'Articles' },
  { href: '/admin/transfer', label: 'Livraisons' },
]

export default function AdminHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  // On narrow screens the links move to their own line, so none is cut off. The delivery
  // pages keep their header exactly as it was.
  const wraps = !pathname.startsWith('/admin/transfer')

  async function logout() {
    // Without the session nothing more can be sent, so ask before stopping an upload.
    if (anyActive(getLanes()) && !window.confirm("Des photos sont encore en cours d'envoi. Se déconnecter arrête l'envoi. Voulez-vous vous déconnecter quand même ?")) return
    forgetDelivery()
    setLoading(true)
    await fetch('/api/admin/logout', { method: 'POST' })
    router.push('/admin/login')
    router.refresh()
  }

  // The upload panel sits next to the header, not inside it: the header's
  // backdrop filter would pin a fixed panel to the header instead of the screen.
  return (
    <>
      <header
        style={{
          position: 'sticky',
          top: 0,
          zIndex: 50,
          background: 'rgba(255,255,255,0.9)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid rgb(229, 231, 235)',
        }}
      >
        <div
          className={wraps ? 'flex-wrap lg:flex-nowrap' : undefined}
          style={{
            maxWidth: '1120px',
            margin: '0 auto',
            padding: '14px 24px',
            display: 'flex',
            alignItems: 'center',
            gap: wraps ? '10px 20px' : '20px',
            whiteSpace: wraps ? 'nowrap' : undefined,
          }}
        >
          <Link
            href="/admin"
            style={{ fontWeight: 700, fontSize: '18px', letterSpacing: '-0.02em', color: 'rgb(17,17,19)' }}
          >
            SabShots<span className={wraps ? 'max-[430px]:hidden' : undefined} style={{ color: 'rgb(37, 211, 102)' }}> Admin</span>
          </Link>

          <nav className={wraps ? 'order-last w-full flex-wrap lg:order-none lg:ml-2 lg:w-auto lg:flex-nowrap' : undefined} style={{ display: 'flex', gap: '4px', marginLeft: wraps ? undefined : '8px' }}>
            {LINKS.map((l) => {
              const active = l.href === '/admin' ? pathname === '/admin' : pathname.startsWith(l.href)
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '10px',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: active ? 'rgb(17,17,19)' : 'rgb(107,114,128)',
                    background: active ? 'rgb(238,240,244)' : 'transparent',
                  }}
                >
                  {l.label}
                </Link>
              )
            })}
          </nav>

          <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', alignItems: 'center' }}>
            <Link
              href="/"
              target="_blank"
              style={{ fontSize: '13px', color: 'rgb(107,114,128)' }}
            >
              Voir le site ↗
            </Link>
            <button
              data-leave
              onClick={logout}
              disabled={loading}
              style={{
                padding: '8px 16px',
                borderRadius: '10px',
                fontSize: '14px',
                fontWeight: 600,
                border: '1px solid rgb(229,231,235)',
                background: 'white',
                color: 'rgb(17,17,19)',
                cursor: 'pointer',
              }}
            >
              {loading ? '…' : 'Déconnexion'}
            </button>
          </div>
        </div>
      </header>
      <UploadIndicator />
    </>
  )
}
