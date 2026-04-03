'use client'

// ============================================================
// RUGBY MANAGER PRO — Pagina Presenze
// Registra presente/assente/giustificato/infortunato con 1 tap
// ============================================================

import { useEffect, useState, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'
import { toast } from 'sonner'
import { ChevronLeft, UserCheck, UserX, Clock3, Bandage, Save, Users } from 'lucide-react'
import type { Allenamento, Giocatore, StatoPresenza } from '@/lib/types'
import Image from 'next/image'

// ──────────────────────────────────────────────────────────
// TIPI
// ──────────────────────────────────────────────────────────
interface GiocatoreConPresenza extends Giocatore {
  presenzaId: string | null
  stato: StatoPresenza
}

const STATI: { valore: StatoPresenza; label: string; colore: string; icona: React.ReactNode }[] = [
  { valore: 'PRESENTE',    label: 'Presente',    colore: 'bg-green-600 hover:bg-green-700 text-white',  icona: <UserCheck className="w-5 h-5" /> },
  { valore: 'ASSENTE',     label: 'Assente',     colore: 'bg-red-700 hover:bg-red-800 text-white',      icona: <UserX className="w-5 h-5" /> },
  { valore: 'GIUSTIFICATO',label: 'Giustificato',colore: 'bg-yellow-500 hover:bg-yellow-600 text-white',icona: <Clock3 className="w-5 h-5" /> },
  { valore: 'INFORTUNATO', label: 'Infortunato', colore: 'bg-orange-600 hover:bg-orange-700 text-white', icona: <Bandage className="w-5 h-5" /> },
]

// ──────────────────────────────────────────────────────────
// LISTA ALLENAMENTI (pagina /presenze)
// ──────────────────────────────────────────────────────────
export default function PresenzeListPage() {
  const supabase = createClient()
  const { isStaff } = useAuth()
  const router = useRouter()
  const [allenamenti, setAllenamenti] = useState<Allenamento[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!isStaff) { router.push('/dashboard'); return }
    supabase
      .from('allenamenti')
      .select('*')
      .order('data', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        setAllenamenti(data ?? [])
        setLoading(false)
      })
  }, [isStaff, router, supabase])

  if (loading) return <LoadingSkeleton />

  return (
    <div className="px-4 pt-4 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold text-verde-600">Presenze</h2>
        <button
          onClick={() => router.push('/allenamenti/nuovo')}
          className="btn-secondary py-2 px-4 text-sm"
        >
          + Nuovo allenamento
        </button>
      </div>

      {allenamenti.length === 0 && (
        <div className="card text-center py-12">
          <p className="text-muted text-lg">Nessun allenamento</p>
          <p className="text-muted text-sm mt-1">Crea il primo allenamento per iniziare</p>
        </div>
      )}

      <div className="space-y-2">
        {allenamenti.map(all => {
          const data = parseISO(all.data)
          return (
            <button
              key={all.id}
              onClick={() => router.push(`/presenze/${all.id}`)}
              className="card-hover w-full text-left flex items-center gap-3"
            >
              <div className="w-12 h-12 bg-verde-100 rounded-xl flex flex-col items-center justify-center flex-shrink-0">
                <span className="text-xs font-bold text-verde-600 uppercase leading-none">
                  {format(data, 'MMM', { locale: it })}
                </span>
                <span className="text-xl font-bold text-verde-600 leading-none">
                  {format(data, 'd')}
                </span>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-verde-600">{all.luogo}</p>
                <p className="text-sm text-muted">{all.ora} · {format(data, 'EEEE', { locale: it })}</p>
                {all.note && <p className="text-xs text-muted truncate mt-0.5">{all.note}</p>}
              </div>
              <ChevronLeft className="w-4 h-4 text-muted rotate-180 flex-shrink-0" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────
// SCHERMATA PRESENZE SINGOLO ALLENAMENTO (/presenze/[id])
// ──────────────────────────────────────────────────────────

// Questo è il componente per /presenze/[id]/page.tsx
// Lo esportiamo separatamente per chiarezza

export function PresenzaAllenamento({ allenamentoId }: { allenamentoId: string }) {
  const supabase = createClient()
  const router   = useRouter()
  const { isStaff } = useAuth()

  const [allenamento,  setAllenamento]  = useState<Allenamento | null>(null)
  const [giocatori,    setGiocatori]    = useState<GiocatoreConPresenza[]>([])
  const [saving,       setSaving]       = useState<Set<string>>(new Set())
  const [loading,      setLoading]      = useState(true)
  const [filtroNome,   setFiltroNome]   = useState('')

  const fetchDati = useCallback(async () => {
    const [{ data: all }, { data: giocat }, { data: presenze }] = await Promise.all([
      supabase.from('allenamenti').select('*').eq('id', allenamentoId).single(),
      supabase.from('giocatori').select('*').eq('attivo', true).order('cognome'),
      supabase.from('presenze_allenamento').select('*').eq('allenamento_id', allenamentoId),
    ])

    setAllenamento(all)

    const presenzeMap = new Map(
      (presenze ?? []).map(p => [p.giocatore_id, { id: p.id, stato: p.stato as StatoPresenza }])
    )

    setGiocatori(
      (giocat ?? []).map(g => ({
        ...g,
        presenzaId: presenzeMap.get(g.id)?.id ?? null,
        stato: presenzeMap.get(g.id)?.stato ?? 'ASSENTE',
      }))
    )
    setLoading(false)
  }, [supabase, allenamentoId])

  useEffect(() => { fetchDati() }, [fetchDati])

  // Aggiorna stato singolo giocatore (upsert)
  const aggiornaStato = async (giocatoreId: string, nuovoStato: StatoPresenza) => {
    setSaving(prev => new Set(prev).add(giocatoreId))

    const { error } = await supabase
      .from('presenze_allenamento')
      .upsert(
        { allenamento_id: allenamentoId, giocatore_id: giocatoreId, stato: nuovoStato },
        { onConflict: 'allenamento_id,giocatore_id' }
      )

    if (error) {
      toast.error('Errore nel salvataggio')
    } else {
      // Aggiorna stato locale senza refetch
      setGiocatori(prev =>
        prev.map(g => g.id === giocatoreId ? { ...g, stato: nuovoStato } : g)
      )
    }

    setSaving(prev => {
      const next = new Set(prev)
      next.delete(giocatoreId)
      return next
    })
  }

  // Marca tutti come presenti (button "Conferma tutti")
  const confermaTutti = async () => {
    const giocatoriFiltrati = giocatori.filter(g =>
      filtroNome ? `${g.nome} ${g.cognome}`.toLowerCase().includes(filtroNome.toLowerCase()) : true
    )
    for (const g of giocatoriFiltrati) {
      await aggiornaStato(g.id, 'PRESENTE')
    }
    toast.success('Tutti presenti!')
  }

  if (!isStaff) return <div className="p-4 text-center text-muted">Accesso non autorizzato</div>
  if (loading) return <LoadingSkeleton />

  const giocatoriFiltrati = giocatori.filter(g =>
    !filtroNome || `${g.nome} ${g.cognome}`.toLowerCase().includes(filtroNome.toLowerCase())
  )

  // Contatori
  const contatori = {
    PRESENTE:     giocatori.filter(g => g.stato === 'PRESENTE').length,
    ASSENTE:      giocatori.filter(g => g.stato === 'ASSENTE').length,
    GIUSTIFICATO: giocatori.filter(g => g.stato === 'GIUSTIFICATO').length,
    INFORTUNATO:  giocatori.filter(g => g.stato === 'INFORTUNATO').length,
  }

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-verde-600 text-white px-4 py-3 shadow-md">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => router.back()} className="p-1 hover:bg-verde-700 rounded-lg">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="font-display text-lg font-bold">
              {allenamento ? format(parseISO(allenamento.data), 'EEEE d MMMM', { locale: it }) : '…'}
            </h2>
            <p className="text-verde-200 text-xs">{allenamento?.luogo} · {allenamento?.ora}</p>
          </div>
        </div>

        {/* Contatori colorati */}
        <div className="grid grid-cols-4 gap-1.5 text-center">
          <div className="bg-green-600 rounded-lg py-1.5">
            <p className="font-bold text-lg leading-none">{contatori.PRESENTE}</p>
            <p className="text-[10px] opacity-90 mt-0.5">Presenti</p>
          </div>
          <div className="bg-red-700 rounded-lg py-1.5">
            <p className="font-bold text-lg leading-none">{contatori.ASSENTE}</p>
            <p className="text-[10px] opacity-90 mt-0.5">Assenti</p>
          </div>
          <div className="bg-yellow-600 rounded-lg py-1.5">
            <p className="font-bold text-lg leading-none">{contatori.GIUSTIFICATO}</p>
            <p className="text-[10px] opacity-90 mt-0.5">Giustif.</p>
          </div>
          <div className="bg-orange-600 rounded-lg py-1.5">
            <p className="font-bold text-lg leading-none">{contatori.INFORTUNATO}</p>
            <p className="text-[10px] opacity-90 mt-0.5">Infortun.</p>
          </div>
        </div>
      </div>

      <div className="px-4 pt-3 pb-4 space-y-3">
        {/* Filtro nome + bottone conferma tutti */}
        <div className="flex gap-2">
          <input
            type="search"
            placeholder="Cerca giocatore…"
            value={filtroNome}
            onChange={e => setFiltroNome(e.target.value)}
            className="input-field flex-1"
          />
          <button onClick={confermaTutti} className="btn-primary px-3 py-2 text-sm flex-shrink-0">
            <Users className="w-4 h-4" />
            Tutti presenti
          </button>
        </div>

        {/* Lista giocatori */}
        <div className="space-y-2">
          {giocatoriFiltrati.map(g => (
            <GiocatorePresenzaCard
              key={g.id}
              giocatore={g}
              stato={g.stato}
              saving={saving.has(g.id)}
              onCambiaStato={(stato) => aggiornaStato(g.id, stato)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────
// CARD SINGOLO GIOCATORE con 4 bottoni
// ──────────────────────────────────────────────────────────
function GiocatorePresenzaCard({
  giocatore,
  stato,
  saving,
  onCambiaStato,
}: {
  giocatore: Giocatore
  stato: StatoPresenza
  saving: boolean
  onCambiaStato: (stato: StatoPresenza) => void
}) {
  return (
    <div className="card">
      {/* Info giocatore */}
      <div className="flex items-center gap-3 mb-3">
        <div className="relative w-10 h-10 rounded-full overflow-hidden bg-verde-100 flex-shrink-0">
          {giocatore.foto_url ? (
            <Image src={giocatore.foto_url} alt="" fill className="object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center font-bold text-verde-600 text-sm">
              {giocatore.nome[0]}{giocatore.cognome[0]}
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-verde-600 truncate">
            {giocatore.cognome} {giocatore.nome}
          </p>
          <p className="text-xs text-muted">
            {giocatore.numero_maglia && `#${giocatore.numero_maglia} · `}{giocatore.ruolo ?? '—'}
          </p>
        </div>
        {/* Stato corrente badge */}
        <div className={`
          px-2 py-0.5 rounded-full text-xs font-bold
          ${stato === 'PRESENTE'     ? 'bg-green-100 text-green-800'  : ''}
          ${stato === 'ASSENTE'      ? 'bg-red-100 text-red-800'      : ''}
          ${stato === 'GIUSTIFICATO' ? 'bg-yellow-100 text-yellow-800': ''}
          ${stato === 'INFORTUNATO'  ? 'bg-orange-100 text-orange-800': ''}
        `}>
          {saving ? '…' : stato}
        </div>
      </div>

      {/* 4 bottoni stato — touch target generoso */}
      <div className="grid grid-cols-4 gap-1.5">
        {STATI.map(s => (
          <button
            key={s.valore}
            onClick={() => onCambiaStato(s.valore)}
            disabled={saving}
            className={`
              flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl
              transition-all duration-150 active:scale-95 min-h-[56px]
              ${stato === s.valore
                ? `${s.colore} ring-2 ring-offset-1 ring-current opacity-100`
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200 opacity-80'
              }
              ${saving ? 'opacity-50 cursor-not-allowed' : ''}
            `}
            aria-label={s.label}
          >
            {s.icona}
            <span className="text-[10px] font-semibold leading-none">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

function LoadingSkeleton() {
  return (
    <div className="p-4 space-y-3">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="skeleton h-28 rounded-xl2" />
      ))}
    </div>
  )
}
