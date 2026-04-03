'use client'

// ============================================================
// RUGBY MANAGER PRO — Tabellino partita live
// Route: /partite/[id]
// ============================================================

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'
import { toast } from 'sonner'
import { ChevronLeft, Plus, Trash2 } from 'lucide-react'
import type { Partita, Giocatore, EventoPartita, TipoEvento } from '@/lib/types'

const TIPI_EVENTO: { tipo: TipoEvento; emoji: string; label: string; punti: number }[] = [
  { tipo: 'META',           emoji: '🏉', label: 'Meta',          punti: 5 },
  { tipo: 'TRASFORMAZIONE', emoji: '🎯', label: 'Trasformazione', punti: 2 },
  { tipo: 'CALCIO_PIAZZATO',emoji: '⚽', label: 'Calcio piazzato',punti: 3 },
  { tipo: 'DROP',           emoji: '📐', label: 'Drop',           punti: 3 },
  { tipo: 'GIALLO',         emoji: '🟨', label: 'Cartellino giallo',punti: 0 },
  { tipo: 'ROSSO',          emoji: '🟥', label: 'Cartellino rosso', punti: 0 },
]

export default function TabelllinoPage() {
  const params   = useParams()
  const router   = useRouter()
  const supabase = createClient()
  const { isStaff } = useAuth()

  const partitaId = params.id as string

  const [partita,    setPartita]    = useState<Partita | null>(null)
  const [giocatori,  setGiocatori]  = useState<Giocatore[]>([])
  const [eventi,     setEventi]     = useState<(EventoPartita & { giocatore?: Giocatore })[]>([])
  const [loading,    setLoading]    = useState(true)

  // Form aggiunta evento
  const [showForm,   setShowForm]   = useState(false)
  const [tipoSel,    setTipoSel]    = useState<TipoEvento>('META')
  const [giocSel,    setGiocSel]    = useState('')
  const [minuto,     setMinuto]     = useState('')
  const [saving,     setSaving]     = useState(false)

  useEffect(() => {
    async function fetch() {
      const [{ data: p }, { data: g }, { data: ev }] = await Promise.all([
        supabase.from('partite').select('*').eq('id', partitaId).single(),
        supabase.from('giocatori').select('*').eq('attivo', true).order('cognome'),
        supabase.from('eventi_partita')
          .select('*, giocatore:giocatori(*)')
          .eq('partita_id', partitaId)
          .order('minuto', { ascending: true, nullsFirst: false }),
      ])
      setPartita(p)
      setGiocatori(g ?? [])
      setEventi((ev ?? []) as any)
      setLoading(false)
    }
    fetch()
  }, [supabase, partitaId])

  const calcolaPunteggio = () =>
    eventi.reduce((tot, e) => tot + (TIPI_EVENTO.find(t => t.tipo === e.tipo_evento)?.punti ?? 0), 0)

  const aggiungiEvento = async () => {
    setSaving(true)
    const { data, error } = await supabase
      .from('eventi_partita')
      .insert({
        partita_id:   partitaId,
        giocatore_id: giocSel || null,
        tipo_evento:  tipoSel,
        minuto:       minuto ? parseInt(minuto) : null,
      })
      .select('*, giocatore:giocatori(*)')
      .single()

    if (error) {
      toast.error('Errore nel salvataggio')
    } else {
      setEventi(prev => [...prev, data as any].sort((a,b) => (a.minuto ?? 999) - (b.minuto ?? 999)))
      toast.success('Evento aggiunto!')
      setShowForm(false)
      setGiocSel('')
      setMinuto('')
    }
    setSaving(false)
  }

  const eliminaEvento = async (id: string) => {
    await supabase.from('eventi_partita').delete().eq('id', id)
    setEventi(prev => prev.filter(e => e.id !== id))
    toast.success('Evento eliminato')
  }

  // Aggiorna risultato
  const aggiornaRisultato = async (noi: number, loro: number) => {
    await supabase.from('partite').update({ risultato_noi: noi, risultato_loro: loro }).eq('id', partitaId)
    setPartita(prev => prev ? { ...prev, risultato_noi: noi, risultato_loro: loro } : prev)
  }

  if (loading) return <div className="p-4 space-y-2">{[...Array(4)].map((_,i) => <div key={i} className="skeleton h-16 rounded-xl2" />)}</div>

  return (
    <div className="animate-fade-in pb-8">
      {/* Header */}
      <div className="bg-verde-600 text-white px-4 py-4">
        <div className="flex items-center gap-2 mb-3">
          <button onClick={() => router.back()} className="p-1 hover:bg-verde-700 rounded-lg">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <p className="text-verde-200 text-xs">
              {partita ? format(parseISO(partita.data), 'd MMMM yyyy', { locale: it }) : ''}
            </p>
            <h2 className="font-display text-xl font-bold">vs {partita?.avversario}</h2>
          </div>
        </div>

        {/* Punteggio */}
        <div className="flex items-center justify-center gap-4 py-2">
          <div className="text-center">
            <p className="text-verde-200 text-xs mb-1">Noi</p>
            <input
              type="number" min={0}
              value={partita?.risultato_noi ?? ''}
              onChange={e => aggiornaRisultato(parseInt(e.target.value) || 0, partita?.risultato_loro ?? 0)}
              disabled={!isStaff}
              className="w-16 h-16 text-center text-4xl font-display font-bold bg-verde-700 rounded-xl text-white border-0 focus:ring-2 focus:ring-oro"
            />
          </div>
          <span className="text-2xl text-verde-300 font-bold">–</span>
          <div className="text-center">
            <p className="text-verde-200 text-xs mb-1">Loro</p>
            <input
              type="number" min={0}
              value={partita?.risultato_loro ?? ''}
              onChange={e => aggiornaRisultato(partita?.risultato_noi ?? 0, parseInt(e.target.value) || 0)}
              disabled={!isStaff}
              className="w-16 h-16 text-center text-4xl font-display font-bold bg-verde-700 rounded-xl text-white border-0 focus:ring-2 focus:ring-oro"
            />
          </div>
        </div>
        <p className="text-center text-verde-200 text-xs mt-1">Punti segnati: {calcolaPunteggio()}</p>
      </div>

      <div className="px-4 pt-4 space-y-4">
        {/* Lista eventi */}
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-verde-600">Tabellino</h3>
          {isStaff && (
            <button onClick={() => setShowForm(v => !v)} className="btn-secondary py-2 px-3 text-sm">
              <Plus className="w-4 h-4" /> Evento
            </button>
          )}
        </div>

        {/* Form aggiunta */}
        {showForm && isStaff && (
          <div className="card space-y-3 border border-oro-300 animate-fade-in">
            <h4 className="font-semibold text-verde-600">Nuovo evento</h4>

            {/* Tipo evento — bottoni grandi */}
            <div className="grid grid-cols-3 gap-2">
              {TIPI_EVENTO.map(t => (
                <button
                  key={t.tipo}
                  onClick={() => setTipoSel(t.tipo)}
                  className={`py-3 px-2 rounded-xl text-center transition-all
                    ${tipoSel === t.tipo ? 'bg-verde-600 text-white' : 'bg-verde-50 text-verde-700'}
                  `}
                >
                  <div className="text-2xl">{t.emoji}</div>
                  <div className="text-xs font-semibold mt-0.5 leading-tight">{t.label}</div>
                  {t.punti > 0 && <div className="text-[10px] opacity-75">+{t.punti}pt</div>}
                </button>
              ))}
            </div>

            {/* Giocatore */}
            <div>
              <label className="input-label">Giocatore</label>
              <select value={giocSel} onChange={e => setGiocSel(e.target.value)} className="input-field">
                <option value="">— Seleziona giocatore —</option>
                {giocatori.map(g => (
                  <option key={g.id} value={g.id}>
                    {g.cognome} {g.nome} {g.numero_maglia ? `#${g.numero_maglia}` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Minuto */}
            <div>
              <label className="input-label">Minuto</label>
              <input
                type="number" min={1} max={120}
                value={minuto}
                onChange={e => setMinuto(e.target.value)}
                placeholder="es. 42"
                className="input-field"
              />
            </div>

            <div className="flex gap-2">
              <button onClick={aggiungiEvento} disabled={saving} className="btn-primary flex-1 py-3">
                {saving ? '…' : 'Aggiungi'}
              </button>
              <button onClick={() => setShowForm(false)} className="btn-ghost flex-1 py-3">Annulla</button>
            </div>
          </div>
        )}

        {/* Timeline eventi */}
        {eventi.length === 0 ? (
          <div className="card text-center py-8">
            <p className="text-muted">Nessun evento registrato</p>
          </div>
        ) : (
          <div className="space-y-2">
            {eventi.map(e => {
              const tipoInfo = TIPI_EVENTO.find(t => t.tipo === e.tipo_evento)
              return (
                <div key={e.id} className="card flex items-center gap-3">
                  <span className="text-2xl flex-shrink-0">{tipoInfo?.emoji}</span>
                  <div className="flex-1">
                    <p className="font-semibold text-verde-600 text-sm">
                      {e.giocatore
                        ? `${(e.giocatore as any).cognome} ${(e.giocatore as any).nome}`
                        : 'Squadra'
                      }
                    </p>
                    <p className="text-xs text-muted">{tipoInfo?.label}{tipoInfo?.punti ? ` (+${tipoInfo.punti}pt)` : ''}</p>
                  </div>
                  {e.minuto && (
                    <span className="text-sm font-bold text-verde-500">{e.minuto}'</span>
                  )}
                  {isStaff && (
                    <button
                      onClick={() => eliminaEvento(e.id)}
                      className="p-1.5 text-muted hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
