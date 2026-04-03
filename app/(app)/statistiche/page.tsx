'use client'

// ============================================================
// RUGBY MANAGER PRO — Statistiche
// ============================================================

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import Image from 'next/image'
import { Trophy, TrendingUp, Users, Medal } from 'lucide-react'
import type { StatisticheGiocatore } from '@/lib/types'

export default function StatistichePage() {
  const supabase = createClient()
  const [stats,      setStats]      = useState<StatisticheGiocatore[]>([])
  const [loading,    setLoading]    = useState(true)
  const [vista,      setVista]      = useState<'marcatori' | 'presenze' | 'cartellini'>('marcatori')

  useEffect(() => {
    supabase
      .from('statistiche_giocatori')
      .select('*')
      .then(({ data }) => { setStats(data ?? []); setLoading(false) })
  }, [supabase])

  const ordinati = [...stats].sort((a, b) => {
    if (vista === 'marcatori') return b.punti_totali - a.punti_totali
    if (vista === 'presenze')  return b.presenze_allenamento - a.presenze_allenamento
    return (b.cartellini_gialli + b.cartellini_rossi * 2) - (a.cartellini_gialli + a.cartellini_rossi * 2)
  })

  const totaleSquadra = stats.reduce((acc, s) => ({
    mete:    acc.mete    + s.mete,
    punti:   acc.punti   + s.punti_totali,
    presenze: acc.presenze + s.presenze_allenamento,
    partite: acc.partite + s.partite_giocate,
  }), { mete: 0, punti: 0, presenze: 0, partite: 0 })

  return (
    <div className="px-4 pt-4 pb-4 space-y-4 animate-fade-in">
      <h2 className="font-display text-2xl font-bold text-verde-600">Statistiche</h2>

      {/* Riepilogo squadra */}
      <div className="bg-verde-600 rounded-xl2 p-4 text-white">
        <p className="text-verde-200 text-sm mb-3 font-semibold">📊 Riepilogo squadra</p>
        <div className="grid grid-cols-4 gap-2 text-center">
          <div>
            <p className="text-2xl font-bold font-display">{totaleSquadra.mete}</p>
            <p className="text-[10px] text-verde-200">Mete</p>
          </div>
          <div>
            <p className="text-2xl font-bold font-display">{totaleSquadra.punti}</p>
            <p className="text-[10px] text-verde-200">Punti</p>
          </div>
          <div>
            <p className="text-2xl font-bold font-display">{totaleSquadra.presenze}</p>
            <p className="text-[10px] text-verde-200">Presenze</p>
          </div>
          <div>
            <p className="text-2xl font-bold font-display">{stats.length}</p>
            <p className="text-[10px] text-verde-200">Giocatori</p>
          </div>
        </div>
      </div>

      {/* Selettore vista */}
      <div className="flex gap-2">
        {([
          { v: 'marcatori',   label: '🏉 Marcatori' },
          { v: 'presenze',    label: '✅ Presenze'  },
          { v: 'cartellini',  label: '🟨 Cartellini'},
        ] as const).map(({ v, label }) => (
          <button
            key={v}
            onClick={() => setVista(v)}
            className={`flex-1 py-2 rounded-xl text-xs font-semibold transition-colors
              ${vista === v ? 'bg-verde-600 text-white' : 'bg-surface text-verde-600 border border-verde-200'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Classifica */}
      {loading ? (
        <div className="space-y-2">{[...Array(6)].map((_, i) => <div key={i} className="skeleton h-16 rounded-xl2" />)}</div>
      ) : (
        <div className="space-y-2">
          {ordinati.map((s, idx) => (
            <ClassificaRow key={s.id} giocatore={s} posizione={idx + 1} vista={vista} />
          ))}
        </div>
      )}
    </div>
  )
}

function ClassificaRow({
  giocatore, posizione, vista
}: {
  giocatore: StatisticheGiocatore
  posizione: number
  vista: 'marcatori' | 'presenze' | 'cartellini'
}) {
  const valore =
    vista === 'marcatori'  ? giocatore.punti_totali :
    vista === 'presenze'   ? giocatore.presenze_allenamento :
    giocatore.cartellini_gialli + giocatore.cartellini_rossi

  const dettaglio =
    vista === 'marcatori'
      ? `${giocatore.mete}m · ${giocatore.trasformazioni}t · ${giocatore.calci_piazzati}p`
      : vista === 'presenze'
      ? `${giocatore.partite_giocate} partite`
      : `${giocatore.cartellini_gialli}🟨 ${giocatore.cartellini_rossi}🟥`

  const podioIcon = posizione === 1 ? '🥇' : posizione === 2 ? '🥈' : posizione === 3 ? '🥉' : null

  return (
    <div className={`card flex items-center gap-3 ${posizione <= 3 ? 'border border-oro-300' : ''}`}>
      {/* Posizione */}
      <div className="w-8 text-center flex-shrink-0">
        {podioIcon
          ? <span className="text-xl">{podioIcon}</span>
          : <span className="font-bold text-muted text-sm">{posizione}</span>
        }
      </div>

      {/* Avatar */}
      <div className="relative w-10 h-10 rounded-full overflow-hidden bg-verde-100 flex-shrink-0">
        {giocatore.foto_url ? (
          <Image src={giocatore.foto_url} alt="" fill className="object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center font-bold text-verde-600 text-xs">
            {giocatore.nome[0]}{giocatore.cognome[0]}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-bold text-verde-600 text-sm truncate">
          {giocatore.cognome} {giocatore.nome}
        </p>
        <p className="text-xs text-muted truncate">{dettaglio}</p>
      </div>

      {/* Valore principale */}
      <div className={`flex-shrink-0 text-right ${posizione === 1 ? 'text-oro-600' : 'text-verde-600'}`}>
        <p className="text-2xl font-display font-bold">{valore}</p>
        <p className="text-[10px] text-muted">
          {vista === 'marcatori' ? 'pts' : vista === 'presenze' ? 'pres.' : 'cart.'}
        </p>
      </div>
    </div>
  )
}
