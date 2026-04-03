'use client'

// ============================================================
// RUGBY MANAGER PRO — Calendario
// ============================================================

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { format, parseISO, isToday, isPast } from 'date-fns'
import { it } from 'date-fns/locale'
import { MapPin, Clock, ChevronRight, Plus } from 'lucide-react'
import type { Allenamento, Partita } from '@/lib/types'

type EventoCalendario =
  | (Allenamento & { _tipo: 'allenamento' })
  | (Partita     & { _tipo: 'partita' })

export default function CalendarioPage() {
  const supabase = createClient()
  const router   = useRouter()
  const { isStaff } = useAuth()

  const [eventi,  setEventi]  = useState<EventoCalendario[]>([])
  const [loading, setLoading] = useState(true)
  const [filtro,  setFiltro]  = useState<'tutti' | 'allenamenti' | 'partite'>('tutti')

  useEffect(() => {
    async function fetch() {
      const [{ data: all }, { data: par }] = await Promise.all([
        supabase.from('allenamenti').select('*').order('data', { ascending: false }).limit(30),
        supabase.from('partite').select('*').order('data', { ascending: false }).limit(30),
      ])

      const merged: EventoCalendario[] = [
        ...(all ?? []).map(a => ({ ...a, _tipo: 'allenamento' as const })),
        ...(par ?? []).map(p => ({ ...p, _tipo: 'partita' as const })),
      ].sort((a, b) => b.data.localeCompare(a.data))

      setEventi(merged)
      setLoading(false)
    }
    fetch()
  }, [supabase])

  const filtrati = eventi.filter(e =>
    filtro === 'tutti' ? true :
    filtro === 'allenamenti' ? e._tipo === 'allenamento' :
    e._tipo === 'partita'
  )

  // Raggruppa per mese
  const perMese: Record<string, EventoCalendario[]> = {}
  filtrati.forEach(e => {
    const mese = format(parseISO(e.data), 'MMMM yyyy', { locale: it })
    if (!perMese[mese]) perMese[mese] = []
    perMese[mese].push(e)
  })

  return (
    <div className="px-4 pt-4 pb-4 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold text-verde-600">Calendario</h2>
        {isStaff && (
          <button onClick={() => router.push('/calendario/nuovo')} className="btn-secondary py-2 px-3 text-sm">
            <Plus className="w-4 h-4" /> Aggiungi
          </button>
        )}
      </div>

      {/* Filtri */}
      <div className="flex gap-2">
        {(['tutti', 'allenamenti', 'partite'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFiltro(f)}
            className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-colors
              ${filtro === f ? 'bg-verde-600 text-white' : 'bg-surface text-verde-600 border border-verde-200'}`}
          >
            {f === 'tutti' ? 'Tutti' : f === 'allenamenti' ? '🏃 Allenamenti' : '🏉 Partite'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">{[...Array(5)].map((_, i) => <div key={i} className="skeleton h-20 rounded-xl2" />)}</div>
      ) : Object.keys(perMese).length === 0 ? (
        <div className="card text-center py-10"><p className="text-muted">Nessun evento</p></div>
      ) : (
        Object.entries(perMese).map(([mese, eventiMese]) => (
          <div key={mese}>
            <h3 className="text-sm font-bold text-muted uppercase tracking-widest mb-2 capitalize">{mese}</h3>
            <div className="space-y-2">
              {eventiMese.map(e => <EventoCard key={`${e._tipo}-${e.id}`} evento={e} onClick={() => {
                if (e._tipo === 'allenamento') router.push(`/presenze/${e.id}`)
                else router.push(`/partite/${e.id}`)
              }} />)}
            </div>
          </div>
        ))
      )}
    </div>
  )
}

function EventoCard({ evento, onClick }: { evento: EventoCalendario; onClick: () => void }) {
  const data = parseISO(evento.data)
  const passato = isPast(data) && !isToday(data)
  const isPartita = evento._tipo === 'partita'

  return (
    <button onClick={onClick} className={`card-hover w-full flex items-center gap-3 ${passato ? 'opacity-60' : ''}`}>
      {/* Data */}
      <div className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center flex-shrink-0
        ${isPartita ? 'bg-oro-50' : 'bg-verde-50'}`}>
        <span className={`text-[10px] font-bold uppercase ${isPartita ? 'text-oro-700' : 'text-verde-500'}`}>
          {format(data, 'MMM', { locale: it })}
        </span>
        <span className="text-xl font-bold text-verde-600 leading-none">{format(data, 'd')}</span>
      </div>

      <div className="flex-1 text-left min-w-0">
        {isToday(data) && (
          <span className="text-[10px] font-bold text-green-600 uppercase tracking-wide">Oggi · </span>
        )}
        <p className="font-bold text-verde-600 truncate text-sm">
          {isPartita ? `vs ${(evento as Partita).avversario}` : `Allenamento`}
        </p>
        <div className="flex items-center gap-2 mt-0.5 text-xs text-muted">
          {isPartita ? (
            <>
              <span>{(evento as Partita).casa_fuori === 'CASA' ? '🏠' : '✈️'}</span>
              <Clock className="w-3 h-3" />
              <span>{(evento as Partita).ora_ritrovo ?? '—'}</span>
              {(evento as Partita).risultato_noi !== null && (
                <span className="font-bold text-verde-600 ml-1">
                  {(evento as Partita).risultato_noi} – {(evento as Partita).risultato_loro}
                </span>
              )}
            </>
          ) : (
            <>
              <MapPin className="w-3 h-3" /><span>{(evento as Allenamento).luogo}</span>
              <Clock className="w-3 h-3" /><span>{(evento as Allenamento).ora}</span>
            </>
          )}
        </div>
      </div>
      <ChevronRight className="w-4 h-4 text-muted flex-shrink-0" />
    </button>
  )
}
