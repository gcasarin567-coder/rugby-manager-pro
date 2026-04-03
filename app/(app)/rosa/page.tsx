'use client'

// ============================================================
// RUGBY MANAGER PRO — Rosa (Lista Giocatori)
// ============================================================

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { Search, Plus, ChevronRight, Phone, Mail } from 'lucide-react'
import type { Giocatore } from '@/lib/types'

const RUOLI_RUGBY = [
  'Tutti', 'Pilone', 'Tallonatore', 'Seconda linea',
  'Flanker', 'Numero 8', 'Mediano mischia', 'Apertura',
  'Centro', 'Ala', 'Estremo'
]

export default function RosaPage() {
  const supabase = createClient()
  const router   = useRouter()
  const { isStaff } = useAuth()

  const [giocatori, setGiocatori] = useState<Giocatore[]>([])
  const [loading,   setLoading]   = useState(true)
  const [cerca,     setCerca]     = useState('')
  const [ruoloFiltro, setRuoloFiltro] = useState('Tutti')

  useEffect(() => {
    supabase
      .from('giocatori')
      .select('*')
      .eq('attivo', true)
      .order('cognome')
      .then(({ data }) => { setGiocatori(data ?? []); setLoading(false) })
  }, [supabase])

  const filtrati = giocatori.filter(g => {
    const matchNome = !cerca ||
      `${g.nome} ${g.cognome}`.toLowerCase().includes(cerca.toLowerCase())
    const matchRuolo = ruoloFiltro === 'Tutti' || g.ruolo === ruoloFiltro
    return matchNome && matchRuolo
  })

  return (
    <div className="px-4 pt-4 pb-4 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold text-verde-600">
          Rosa <span className="text-muted text-lg font-normal">({giocatori.length})</span>
        </h2>
        {isStaff && (
          <button onClick={() => router.push('/rosa/nuovo')} className="btn-secondary py-2 px-3 text-sm">
            <Plus className="w-4 h-4" /> Aggiungi
          </button>
        )}
      </div>

      {/* Cerca */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted w-5 h-5" />
        <input
          type="search"
          placeholder="Cerca giocatore…"
          value={cerca}
          onChange={e => setCerca(e.target.value)}
          className="input-field pl-11"
        />
      </div>

      {/* Filtro ruolo — scroll orizzontale */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-4 px-4">
        {RUOLI_RUGBY.map(r => (
          <button
            key={r}
            onClick={() => setRuoloFiltro(r)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-semibold transition-colors
              ${ruoloFiltro === r
                ? 'bg-verde-600 text-white'
                : 'bg-surface text-verde-600 border border-verde-200'
              }`}
          >
            {r}
          </button>
        ))}
      </div>

      {/* Lista */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => <div key={i} className="skeleton h-20 rounded-xl2" />)}
        </div>
      ) : filtrati.length === 0 ? (
        <div className="card text-center py-10">
          <p className="text-muted">Nessun giocatore trovato</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtrati.map(g => (
            <button
              key={g.id}
              onClick={() => router.push(`/rosa/${g.id}`)}
              className="card-hover w-full flex items-center gap-3"
            >
              <div className="relative w-12 h-12 rounded-full overflow-hidden bg-verde-100 flex-shrink-0">
                {g.foto_url ? (
                  <Image src={g.foto_url} alt="" fill className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-bold text-verde-600">
                    {g.nome[0]}{g.cognome[0]}
                  </div>
                )}
                {g.numero_maglia && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-oro rounded-full flex items-center justify-center">
                    <span className="text-[9px] font-bold text-verde-900">{g.numero_maglia}</span>
                  </div>
                )}
              </div>
              <div className="flex-1 text-left min-w-0">
                <p className="font-bold text-verde-600 truncate">{g.cognome} {g.nome}</p>
                <p className="text-xs text-muted truncate">{g.ruolo ?? '—'}</p>
              </div>
              <div className="flex gap-2 text-muted">
                {g.telefono && <Phone className="w-4 h-4" />}
                {g.email && <Mail className="w-4 h-4" />}
                <ChevronRight className="w-4 h-4" />
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
