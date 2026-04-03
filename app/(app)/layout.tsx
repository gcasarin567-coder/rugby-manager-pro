'use client'

// ============================================================
// RUGBY MANAGER PRO — Layout App (dopo login)
// Contiene: header, bottom navigation, protezione rotta
// ============================================================

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  ClipboardList,
  BarChart3,
  LogOut,
  Bell,
} from 'lucide-react'

interface NavItem {
  href:    string
  label:   string
  icon:    React.ReactNode
  staffOnly?: boolean
}

const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard',    label: 'Home',     icon: <LayoutDashboard className="w-5 h-5" /> },
  { href: '/rosa',         label: 'Rosa',     icon: <Users className="w-5 h-5" /> },
  { href: '/calendario',   label: 'Calendario', icon: <CalendarDays className="w-5 h-5" /> },
  { href: '/presenze',     label: 'Presenze', icon: <ClipboardList className="w-5 h-5" />, staffOnly: true },
  { href: '/statistiche',  label: 'Stats',    icon: <BarChart3 className="w-5 h-5" /> },
]

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router   = useRouter()
  const pathname = usePathname()
  const { user, profilo, loading, isStaff, signOut } = useAuth()

  // Proteggi tutte le pagine dell'app
  useEffect(() => {
    if (!loading && !user) router.push('/login')
  }, [user, loading, router])

  if (loading || !user) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-verde-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-muted font-body">Caricamento…</p>
        </div>
      </div>
    )
  }

  const visibleNav = NAV_ITEMS.filter(item => !item.staffOnly || isStaff)

  return (
    <div className="min-h-dvh flex flex-col bg-background">

      {/* ── TOP HEADER ── */}
      <header className="page-header">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏉</span>
          <div>
            <h1 className="font-display text-lg font-bold leading-tight">Rugby Manager</h1>
            <p className="text-verde-200 text-xs leading-tight">
              {profilo?.nome} {profilo?.cognome} · {profilo?.ruolo}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Notifiche (futura funzionalità) */}
          <button
            aria-label="Notifiche"
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-verde-700 text-white transition-colors"
          >
            <Bell className="w-5 h-5" />
          </button>

          {/* Logout */}
          <button
            onClick={signOut}
            aria-label="Esci"
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-verde-700 text-white transition-colors"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* ── CONTENUTO PAGINA ── */}
      <main className="flex-1 overflow-auto pb-24">
        {children}
      </main>

      {/* ── BOTTOM NAVIGATION ── */}
      <nav className="bottom-nav">
        {visibleNav.map(item => {
          const isActive = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`bottom-nav-item ${isActive ? 'active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              {/* Dot indicatore attivo */}
              <div className={`relative ${isActive ? 'text-verde-600' : 'text-muted'}`}>
                {item.icon}
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 bg-oro rounded-full" />
                )}
              </div>
              <span className={`text-[10px] font-semibold ${isActive ? 'text-verde-600' : 'text-muted'}`}>
                {item.label}
              </span>
            </Link>
          )
        })}

        {/* Convocazioni — solo staff — bottone centrale prominente */}
        {isStaff && (
          <Link
            href="/convocazioni"
            className={`bottom-nav-item ${pathname.startsWith('/convocazioni') ? 'active' : ''}`}
          >
            <div className={`relative w-11 h-11 rounded-full flex items-center justify-center
                             ${pathname.startsWith('/convocazioni')
                               ? 'bg-verde-600 text-white shadow-button'
                               : 'bg-verde-100 text-verde-600'
                             } transition-colors`}>
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-semibold text-muted">Convocare</span>
          </Link>
        )}
      </nav>
    </div>
  )
}
