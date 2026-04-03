'use client'

// ============================================================
// RUGBY MANAGER PRO — Pagina Login
// ============================================================

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { toast } from 'sonner'
import { Eye, EyeOff, Lock, Mail, Shield } from 'lucide-react'

export default function LoginPage() {
  const router  = useRouter()
  const supabase = createClient()
  const { user, loading } = useAuth()

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [showPwd,  setShowPwd]  = useState(false)
  const [busy,     setBusy]     = useState(false)

  // Se già loggato, manda alla dashboard
  useEffect(() => {
    if (!loading && user) router.push('/dashboard')
  }, [user, loading, router])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !password) {
      toast.error('Inserisci email e password')
      return
    }
    setBusy(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      toast.error(
        error.message === 'Invalid login credentials'
          ? 'Email o password non corretti'
          : error.message
      )
      setBusy(false)
    } else {
      toast.success('Benvenuto!')
      router.push('/dashboard')
    }
  }

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-verde-600">
        <div className="w-10 h-10 border-4 border-oro border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-dvh flex flex-col bg-verde-600 relative overflow-hidden">

      {/* Decorazione sfondo */}
      <div className="absolute inset-0 opacity-5 pointer-events-none select-none">
        <div className="absolute top-[-10%] right-[-10%] w-[60vw] h-[60vw] rounded-full bg-oro" />
        <div className="absolute bottom-[-15%] left-[-15%] w-[70vw] h-[70vw] rounded-full bg-white" />
      </div>

      {/* Logo / Header */}
      <div className="flex flex-col items-center justify-center pt-16 pb-8 px-6 relative z-10">
        <div className="w-20 h-20 bg-oro rounded-2xl flex items-center justify-center mb-4 shadow-button">
          <span className="text-4xl">🏉</span>
        </div>
        <h1 className="font-display text-3xl font-bold text-white">Rugby Manager</h1>
        <p className="text-verde-200 mt-1 text-sm">Gestionale Squadra</p>
      </div>

      {/* Card Form */}
      <div className="flex-1 bg-background rounded-t-[2rem] px-6 pt-8 pb-12 relative z-10 animate-slide-up">
        <h2 className="font-display text-2xl font-bold text-verde-600 mb-6">Accedi</h2>

        <form onSubmit={handleLogin} className="flex flex-col gap-5">

          {/* Email */}
          <div>
            <label className="input-label">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-muted w-5 h-5" />
              <input
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="nome@squadra.it"
                className="input-field pl-11"
                disabled={busy}
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="input-label">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-muted w-5 h-5" />
              <input
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field pl-11 pr-12"
                disabled={busy}
              />
              <button
                type="button"
                onClick={() => setShowPwd(v => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted p-1"
                aria-label={showPwd ? 'Nascondi password' : 'Mostra password'}
              >
                {showPwd ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={busy}
            className="btn-primary btn-xl mt-2 w-full"
          >
            {busy ? (
              <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <Shield className="w-5 h-5" />
                Entra
              </>
            )}
          </button>
        </form>

        {/* Info ruoli */}
        <div className="mt-8 p-4 bg-verde-50 rounded-xl2 border border-verde-100">
          <p className="text-xs font-semibold text-verde-600 mb-2 uppercase tracking-wide">Accesso per ruolo</p>
          <div className="grid grid-cols-2 gap-1.5 text-xs text-muted">
            <div>🛡️ Admin — tutto</div>
            <div>🏋️ Allenatore — gestione</div>
            <div>🏉 Giocatore — profilo</div>
            <div>👪 Genitore — figlio</div>
          </div>
        </div>

        <p className="text-center text-sm text-muted mt-6">
          Contatta il tuo allenatore per ricevere le credenziali
        </p>
      </div>
    </div>
  )
}
