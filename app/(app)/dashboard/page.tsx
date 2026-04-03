'use client'

// ============================================================
// RUGBY MANAGER PRO — Dashboard
// Vista diversa per ALLENATORE vs GIOCATORE vs GENITORE
// ============================================================

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { format, isToday, isTomorrow, parseISO, differenceInDays } from 'date-fns'
import { it } from 'date-fns/locale'
import Link from 'next/link'
import {
  TrendingUp, Users, Calendar, CheckCircle2,
  AlertCircle, Clock, ChevronRight, Trophy, Shield
} from 'lucide-react'
import type { Allenamento, Partita, Convocazione } from '@/lib/types'

// ──────────────────────────────────────────────────────────
// TIPI DATI DASHBOARD
// ──────────────────────────────────────────────────────────
interface DashboardStaffData {
  percentualePresenze: number
  prossimiEventi: (Allenamento | Partita)[]
  convocazioniDaConfermare: number
  totaleGiocatori: number
}

interface DashboardGiocatoreData {
  prossimeConvocazioni: Convocazione[]
  miePresenze: number
  mieMete: number
  mioRuolo: string | null
}

// ──────────────────────────────────────────────────────────
// COMPONENTE PRINCIPALE
// ──────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { profilo, ruolo, isStaff } = useAuth()

  return (
    <div className="px-4 pt-4 pb-2 space-y-4 animate-fade-in">
      {/* Saluto */}
      <div className="pt-1">
        <p className="text-muted text-sm">
          {format(new Date(), "EEEE d MMMM yyyy", { locale: it })}
        </p>
        <h2 className="font-display text-2xl font-bold text-verde-600 mt-0.5">
          Ciao, {profilo?.nome || 'Atleta'} 👋
        </h2>
      </div>

      {isStaff
        ? <DashboardStaff />
        : <DashboardGiocatore />
      }
    </div>
  )
}

// ──────────────────────────────────────────────────────────
// DASHBOARD STAFF (Admin + Allenatore)
// ──────────────────────────────────────────────────────────
function DashboardStaff() {
  const supabase = createClient()
  const [data, setData] = useState<DashboardStaffData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      const oggi = new Date().toISOString().split('T')[0]
      const settimanaFa = new Date(Date.now() - 7*24*60*60*1000).toISOString().split('T')[0]

      // % presenze ultimi 7 giorni
      const { data: presenze } = await supabase
        .from('presenze_allenamento')
        .select('stato, allenamenti!inner(data)')
        .gte('allenamenti.data', settimanaFa)

      const totalePresenze = presenze?.length ?? 0
      const presentiCount  = presenze?.filter(p => p.stato === 'PRESENTE').length ?? 0
      const percentuale    = totalePresenze > 0
        ? Math.round((presentiCount / totalePresenze) * 100)
        : 0

      // Prossimi 3 eventi (allenamenti + partite)
      const [{ data: allenamenti }, { data: partite }] = await Promise.all([
        supabase.from('allenamenti').select('*').gte('data', oggi).order('data').limit(3),
        supabase.from('partite').select('*').gte('data', oggi).order('data').limit(3),
      ])

      const eventi = [
        ...(allenamenti ?? []).map(a => ({ ...a, _tipo: 'allenamento' as const })),
        ...(partite ?? []).map(p => ({ ...p, _tipo: 'partita' as const })),
      ]
        .sort((a, b) => a.data.localeCompare(b.data))
        .slice(0, 3)

      // Convocazioni da confermare
      const { count } = await supabase
        .from('convocazioni')
        .select('*', { count: 'exact', head: true })
        .eq('conferma', 'PENDING')

      // Totale giocatori attivi
      const { count: totGiocatori } = await supabase
        .from('giocatori')
        .select('*', { count: 'exact', head: true })
        .eq('attivo', true)

      setData({
        percentualePresenze: percentuale,
        prossimiEventi: eventi as any,
        convocazioniDaConfermare: count ?? 0,
        totaleGiocatori: totGiocatori ?? 0,
      })
      setLoading(false)
    }
    fetchData()
  }, [supabase])

  if (loading) return <DashboardSkeleton />

  return (
    <div className="space-y-4">

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3">
        <KpiCard
          icon={<TrendingUp className="w-5 h-5" />}
          label="Presenze 7gg"
          value={`${data?.percentualePresenze ?? 0}%`}
          color={
            (data?.percentualePresenze ?? 0) >= 75 ? 'text-green-700 bg-green-50' :
            (data?.percentualePresenze ?? 0) >= 50 ? 'text-yellow-700 bg-yellow-50' :
                                                     'text-red-700 bg-red-50'
          }
        />
        <KpiCard
          icon={<Users className="w-5 h-5" />}
          label="Giocatori attivi"
          value={String(data?.totaleGiocatori ?? 0)}
          color="text-verde-600 bg-verde-50"
        />
        <KpiCard
          icon={<AlertCircle className="w-5 h-5" />}
          label="Da confermare"
          value={String(data?.convocazioniDaConfermare ?? 0)}
          color={
            (data?.convocazioniDaConfermare ?? 0) > 0
              ? 'text-orange-700 bg-orange-50'
              : 'text-green-700 bg-green-50'
          }
          href="/convocazioni"
        />
        <KpiCard
          icon={<Calendar className="w-5 h-5" />}
          label="Prossimi eventi"
          value={String(data?.prossimiEventi.length ?? 0)}
          color="text-info bg-blue-50"
          href="/calendario"
        />
      </div>

      {/* Prossimi eventi */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-display text-lg font-bold text-verde-600">Prossimi eventi</h3>
          <Link href="/calendario" className="text-sm text-oro font-semibold flex items-center gap-1">
            Tutti <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="space-y-2">
          {data?.prossimiEventi.length === 0 && (
            <p className="text-muted text-sm text-center py-6">Nessun evento programmato</p>
          )}
          {data?.prossimiEventi.map((evento: any) => (
            <EventoCard key={evento.id} evento={evento} />
          ))}
        </div>
      </section>

      {/* Quick actions */}
      <section>
        <h3 className="font-display text-lg font-bold text-verde-600 mb-3">Azioni rapide</h3>
        <div className="grid grid-cols-2 gap-3">
          <QuickAction href="/presenze"     icon="📋" label="Registra presenze" />
          <QuickAction href="/convocazioni" icon="📣" label="Gestisci convocati" />
          <QuickAction href="/rosa/nuovo"   icon="➕" label="Nuovo giocatore" />
          <QuickAction href="/statistiche"  icon="📊" label="Statistiche" />
        </div>
      </section>
    </div>
  )
}

// ──────────────────────────────────────────────────────────
// DASHBOARD GIOCATORE / GENITORE
// ──────────────────────────────────────────────────────────
function DashboardGiocatore() {
  const supabase = createClient()
  const { user } = useAuth()
  const [data, setData] = useState<DashboardGiocatoreData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      if (!user) return

      // Trova il giocatore associato all'utente
      const { data: giocatore } = await supabase
        .from('giocatori')
        .select('id, ruolo')
        .eq('user_id', user.id)
        .single()

      if (!giocatore) {
        setLoading(false)
        return
      }

      const oggi = new Date().toISOString().split('T')[0]

      const [{ data: convocazioni }, { data: presenze }, { data: stats }] = await Promise.all([
        // Prossime convocazioni
        supabase
          .from('convocazioni')
          .select('*, partita:partite(*)')
          .eq('giocatore_id', giocatore.id)
          .gte('partita.data', oggi)
          .order('partita.data')
          .limit(5),
        // Presenze
        supabase
          .from('presenze_allenamento')
          .select('stato')
          .eq('giocatore_id', giocatore.id)
          .eq('stato', 'PRESENTE'),
        // Statistiche mete
        supabase
          .from('eventi_partita')
          .select('tipo_evento')
          .eq('giocatore_id', giocatore.id)
          .eq('tipo_evento', 'META'),
      ])

      setData({
        prossimeConvocazioni: (convocazioni ?? []) as any,
        miePresenze: presenze?.length ?? 0,
        mieMete: stats?.length ?? 0,
        mioRuolo: giocatore.ruolo,
      })
      setLoading(false)
    }
    fetchData()
  }, [supabase, user])

  if (loading) return <DashboardSkeleton />

  return (
    <div className="space-y-4">
      {/* Le mie stats */}
      <div className="grid grid-cols-3 gap-3">
        <KpiCard icon={<CheckCircle2 className="w-5 h-5" />} label="Presenze" value={String(data?.miePresenze ?? 0)} color="text-verde-600 bg-verde-50" />
        <KpiCard icon={<Trophy className="w-5 h-5" />} label="Mete" value={String(data?.mieMete ?? 0)} color="text-oro-600 bg-oro-50" />
        <KpiCard icon={<Shield className="w-5 h-5" />} label="Ruolo" value={data?.mioRuolo ?? '—'} color="text-info bg-blue-50" small />
      </div>

      {/* Prossime convocazioni */}
      <section>
        <h3 className="font-display text-lg font-bold text-verde-600 mb-3">
          Le mie convocazioni
        </h3>
        {(data?.prossimeConvocazioni.length ?? 0) === 0 ? (
          <div className="card text-center py-8">
            <p className="text-muted">Nessuna convocazione prossima</p>
          </div>
        ) : (
          <div className="space-y-2">
            {data?.prossimeConvocazioni.map((conv: any) => (
              <ConvocazioneCard key={conv.id} convocazione={conv} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

// ──────────────────────────────────────────────────────────
// COMPONENTI CARD
// ──────────────────────────────────────────────────────────

function KpiCard({
  icon, label, value, color, href, small
}: {
  icon: React.ReactNode
  label: string
  value: string
  color: string
  href?: string
  small?: boolean
}) {
  const content = (
    <div className={`card flex flex-col gap-1 ${href ? 'card-hover' : ''}`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <p className={`font-bold text-verde-600 ${small ? 'text-sm' : 'text-2xl'} leading-tight mt-1`}>{value}</p>
      <p className="text-xs text-muted font-medium">{label}</p>
    </div>
  )
  return href ? <Link href={href}>{content}</Link> : content
}

function EventoCard({ evento }: { evento: any }) {
  const data = parseISO(evento.data)
  const isAllenamento = '_tipo' in evento && evento._tipo === 'allenamento'

  const etichettaGiorno =
    isToday(data) ? 'Oggi' :
    isTomorrow(data) ? 'Domani' :
    format(data, 'EEE d MMM', { locale: it })

  return (
    <Link
      href={isAllenamento ? `/presenze/${evento.id}` : `/partite/${evento.id}`}
      className="card-hover flex items-center gap-3"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 text-lg
        ${isAllenamento ? 'bg-verde-100' : 'bg-oro-50'}`}>
        {isAllenamento ? '🏃' : '🏉'}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-verde-600 text-sm truncate">
          {isAllenamento ? `Allenamento · ${evento.luogo}` : `vs ${evento.avversario}`}
        </p>
        <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
          <Clock className="w-3 h-3" />
          {etichettaGiorno} · {evento.ora ?? evento.ora_ritrovo ?? '—'}
        </p>
      </div>
      <ChevronRight className="w-4 h-4 text-muted flex-shrink-0" />
    </Link>
  )
}

function ConvocazioneCard({ convocazione }: { convocazione: any }) {
  const partita = convocazione.partita
  const data = partita ? parseISO(partita.data) : null

  const confermaColors: Record<string, string> = {
    PENDING:    'badge-giustificato',
    OK:         'badge-presente',
    NO:         'badge-assente',
    INFORTUNATO:'badge-infortunato',
  }

  return (
    <Link
      href={`/convocazioni/conferma/${convocazione.id}`}
      className="card-hover flex items-center gap-3"
    >
      <div className="w-10 h-10 bg-oro-50 rounded-xl flex items-center justify-center flex-shrink-0 text-xl">
        🏉
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-verde-600 text-sm">
          vs {partita?.avversario ?? '—'}
        </p>
        <p className="text-xs text-muted mt-0.5">
          {data ? format(data, 'd MMMM yyyy', { locale: it }) : '—'} ·{' '}
          <span className="font-medium">{convocazione.ruolo_convocazione}</span>
        </p>
      </div>
      <span className={confermaColors[convocazione.conferma] ?? 'badge-giustificato'}>
        {convocazione.conferma === 'PENDING' ? 'Da confermare' : convocazione.conferma}
      </span>
    </Link>
  )
}

function QuickAction({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link href={href} className="card-hover flex items-center gap-3 p-4">
      <span className="text-2xl">{icon}</span>
      <span className="font-semibold text-verde-600 text-sm leading-tight">{label}</span>
    </Link>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="skeleton h-24 rounded-xl2" />
        ))}
      </div>
      <div className="skeleton h-32 rounded-xl2" />
      <div className="skeleton h-24 rounded-xl2" />
    </div>
  )
}
