'use client'

// ============================================================
// RUGBY MANAGER PRO — Gestione Convocazioni
// Solo ADMIN/ALLENATORE
// Funzioni: seleziona giocatori titolari/riserve, invia, PDF, WhatsApp
// ============================================================

import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { format, parseISO } from 'date-fns'
import { it } from 'date-fns/locale'
import { toast } from 'sonner'
import {
  ChevronRight, Share2, FileDown, Send, Check, X,
  ChevronLeft, Users, Star, User
} from 'lucide-react'
import Image from 'next/image'
import type { Partita, Giocatore, TipoConvocazione } from '@/lib/types'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

// ──────────────────────────────────────────────────────────
// TIPI
// ──────────────────────────────────────────────────────────
interface GiocatoreConvocato extends Giocatore {
  ruolo_convocazione: TipoConvocazione | null // null = non convocato
  convocazioneId: string | null
}

// ──────────────────────────────────────────────────────────
// LISTA PARTITE (pagina /convocazioni)
// ──────────────────────────────────────────────────────────
export default function ConvocazioniListPage() {
  const supabase = createClient()
  const router   = useRouter()
  const { isStaff } = useAuth()

  const [partite,  setPartite]  = useState<Partita[]>([])
  const [loading,  setLoading]  = useState(true)

  useEffect(() => {
    if (!isStaff) { router.push('/dashboard'); return }
    const oggi = new Date().toISOString().split('T')[0]
    supabase
      .from('partite')
      .select('*')
      .gte('data', oggi)
      .order('data')
      .limit(20)
      .then(({ data }) => {
        setPartite(data ?? [])
        setLoading(false)
      })
  }, [isStaff, router, supabase])

  if (!isStaff) return null
  if (loading) return <ListSkeleton />

  return (
    <div className="px-4 pt-4 space-y-4 animate-fade-in">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-bold text-verde-600">Convocazioni</h2>
        <button
          onClick={() => router.push('/partite/nuova')}
          className="btn-secondary py-2 px-4 text-sm"
        >
          + Nuova partita
        </button>
      </div>

      {partite.length === 0 && (
        <div className="card text-center py-12">
          <p className="text-3xl mb-3">📅</p>
          <p className="font-semibold text-verde-600">Nessuna partita programmata</p>
          <p className="text-muted text-sm mt-1">Aggiungi una partita per gestire le convocazioni</p>
        </div>
      )}

      <div className="space-y-2">
        {partite.map(p => {
          const data = parseISO(p.data)
          return (
            <button
              key={p.id}
              onClick={() => router.push(`/convocazioni/${p.id}`)}
              className="card-hover w-full text-left flex items-center gap-3"
            >
              {/* Data */}
              <div className="w-12 h-12 bg-oro-50 rounded-xl flex flex-col items-center justify-center flex-shrink-0">
                <span className="text-[10px] font-bold text-oro-600 uppercase">
                  {format(data, 'MMM', { locale: it })}
                </span>
                <span className="text-xl font-bold text-verde-600 leading-none">
                  {format(data, 'd')}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-verde-600 truncate">vs {p.avversario}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold flex-shrink-0
                    ${p.casa_fuori === 'CASA' ? 'bg-verde-100 text-verde-700' : 'bg-orange-100 text-orange-700'}`}>
                    {p.casa_fuori === 'CASA' ? '🏠 Casa' : '✈️ Trasferta'}
                  </span>
                </div>
                <p className="text-xs text-muted mt-0.5">
                  {format(data, 'EEEE', { locale: it })} · Ritrovo {p.ora_ritrovo ?? '—'}
                  {p.luogo && ` · ${p.luogo}`}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted flex-shrink-0" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────
// GESTIONE CONVOCATI SINGOLA PARTITA (/convocazioni/[id])
// ──────────────────────────────────────────────────────────
export function ConvocazionePartita({ partitaId }: { partitaId: string }) {
  const supabase = createClient()
  const router   = useRouter()
  const { isStaff, user } = useAuth()

  const [partita,    setPartita]    = useState<Partita | null>(null)
  const [giocatori,  setGiocatori]  = useState<GiocatoreConvocato[]>([])
  const [loading,    setLoading]    = useState(true)
  const [saving,     setSaving]     = useState(false)
  const [filtro,     setFiltro]     = useState('')

  const fetchDati = useCallback(async () => {
    const [{ data: p }, { data: g }, { data: conv }] = await Promise.all([
      supabase.from('partite').select('*').eq('id', partitaId).single(),
      supabase.from('giocatori').select('*').eq('attivo', true).order('cognome'),
      supabase.from('convocazioni').select('*').eq('partita_id', partitaId),
    ])

    setPartita(p)

    const convMap = new Map(
      (conv ?? []).map(c => [c.giocatore_id, { id: c.id, ruolo: c.ruolo_convocazione as TipoConvocazione }])
    )

    setGiocatori(
      (g ?? []).map(gio => ({
        ...gio,
        ruolo_convocazione: convMap.get(gio.id)?.ruolo ?? null,
        convocazioneId:     convMap.get(gio.id)?.id ?? null,
      }))
    )
    setLoading(false)
  }, [supabase, partitaId])

  useEffect(() => { fetchDati() }, [fetchDati])

  // Toggle convocazione: non conv → TITOLARE → RISERVA → non conv
  const toggleConvocazione = useCallback((giocatoreId: string) => {
    setGiocatori(prev =>
      prev.map(g => {
        if (g.id !== giocatoreId) return g
        const next: TipoConvocazione | null =
          g.ruolo_convocazione === null      ? 'TITOLARE' :
          g.ruolo_convocazione === 'TITOLARE' ? 'RISERVA'  : null
        return { ...g, ruolo_convocazione: next }
      })
    )
  }, [])

  // Salva su DB
  const salvaConvocazioni = async () => {
    setSaving(true)
    try {
      const convocati = giocatori.filter(g => g.ruolo_convocazione !== null)
      const nonConvocati = giocatori.filter(g => g.ruolo_convocazione === null && g.convocazioneId)

      // Upsert convocati
      if (convocati.length > 0) {
        const { error } = await supabase.from('convocazioni').upsert(
          convocati.map(g => ({
            partita_id: partitaId,
            giocatore_id: g.id,
            ruolo_convocazione: g.ruolo_convocazione!,
            conferma: 'PENDING',
          })),
          { onConflict: 'partita_id,giocatore_id' }
        )
        if (error) throw error
      }

      // Elimina rimossi
      for (const g of nonConvocati) {
        await supabase.from('convocazioni').delete().eq('id', g.convocazioneId!)
      }

      await fetchDati()
      toast.success(`${convocati.length} giocatori convocati salvati!`)
    } catch (e) {
      toast.error('Errore nel salvataggio')
      console.error(e)
    }
    setSaving(false)
  }

  // Esporta PDF
  const esportaPDF = () => {
    if (!partita) return
    const doc = new jsPDF()

    // Header
    doc.setFontSize(20)
    doc.setTextColor(10, 61, 46)
    doc.text('LISTA CONVOCATI', 14, 22)

    doc.setFontSize(12)
    doc.setTextColor(100)
    doc.text(
      `${partita.avversario} | ${format(parseISO(partita.data), 'd MMMM yyyy', { locale: it })}`,
      14, 32
    )

    const titolari = giocatori.filter(g => g.ruolo_convocazione === 'TITOLARE')
    const riserve  = giocatori.filter(g => g.ruolo_convocazione === 'RISERVA')

    autoTable(doc, {
      startY: 40,
      head: [['N°', 'Titolari', 'Ruolo']],
      body: titolari.map((g, i) => [
        String(i + 1),
        `${g.cognome} ${g.nome}`,
        g.ruolo ?? '—',
      ]),
      headStyles: { fillColor: [10, 61, 46], textColor: [255,255,255] },
      alternateRowStyles: { fillColor: [232, 245, 240] },
    })

    const finalY = (doc as any).lastAutoTable.finalY + 8

    autoTable(doc, {
      startY: finalY,
      head: [['N°', 'Riserve', 'Ruolo']],
      body: riserve.map((g, i) => [
        String(i + 1),
        `${g.cognome} ${g.nome}`,
        g.ruolo ?? '—',
      ]),
      headStyles: { fillColor: [212, 175, 55], textColor: [10, 61, 46] },
    })

    doc.save(`convocati-${partita.avversario.replace(/\s+/g, '-')}.pdf`)
    toast.success('PDF generato!')
  }

  // Condividi WhatsApp
  const condividiWhatsApp = () => {
    if (!partita) return
    const titolari = giocatori.filter(g => g.ruolo_convocazione === 'TITOLARE')
    const riserve  = giocatori.filter(g => g.ruolo_convocazione === 'RISERVA')

    const listaTitolari = titolari
      .map((g, i) => `${i+1}. ${g.cognome} ${g.nome}`)
      .join('\n')
    const listaRiserve = riserve
      .map((g, i) => `R${i+1}. ${g.cognome} ${g.nome}`)
      .join('\n')

    const dataFmt = format(parseISO(partita.data), 'd/MM/yyyy', { locale: it })

    const msg = encodeURIComponent(
      `🏉 CONVOCATI vs ${partita.avversario}\n📅 ${dataFmt}\n\n` +
      `*TITOLARI:*\n${listaTitolari}\n\n` +
      (riserve.length > 0 ? `*RISERVE:*\n${listaRiserve}\n\n` : '') +
      `Confermate la presenza rispondendo a questo messaggio!`
    )

    window.open(`https://wa.me/?text=${msg}`, '_blank')
  }

  if (!isStaff) return <div className="p-4 text-center text-muted">Accesso non autorizzato</div>
  if (loading) return <ListSkeleton />

  const titolari  = giocatori.filter(g => g.ruolo_convocazione === 'TITOLARE')
  const riserve   = giocatori.filter(g => g.ruolo_convocazione === 'RISERVA')
  const totaleSel = titolari.length + riserve.length

  const giocatoriFiltrati = giocatori.filter(g =>
    !filtro || `${g.nome} ${g.cognome}`.toLowerCase().includes(filtro.toLowerCase())
  )

  return (
    <div className="animate-fade-in">
      {/* Header sticky */}
      <div className="sticky top-0 z-30 bg-verde-600 text-white px-4 pt-3 pb-3 shadow-md">
        <div className="flex items-center gap-2 mb-2">
          <button onClick={() => router.back()} className="p-1 hover:bg-verde-700 rounded-lg">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <h2 className="font-display text-lg font-bold leading-tight">
              vs {partita?.avversario}
            </h2>
            <p className="text-verde-200 text-xs">
              {partita && format(parseISO(partita.data), 'd MMMM', { locale: it })} ·{' '}
              <span className={`font-semibold ${totaleSel > 15 ? 'text-green-300' : 'text-yellow-300'}`}>
                {totaleSel}/23 selezionati
              </span>
            </p>
          </div>
        </div>

        {/* Contatore titolari/riserve */}
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-verde-700 rounded-lg px-3 py-1.5 flex items-center gap-2">
            <Star className="w-4 h-4 text-oro" />
            <span className="text-sm font-semibold">{titolari.length} Titolari</span>
          </div>
          <div className="bg-verde-700 rounded-lg px-3 py-1.5 flex items-center gap-2">
            <User className="w-4 h-4 text-verde-300" />
            <span className="text-sm font-semibold">{riserve.length} Riserve</span>
          </div>
        </div>
      </div>

      <div className="px-4 pt-3 pb-28 space-y-3">
        {/* Istruzione */}
        <div className="bg-oro-50 border border-oro-200 rounded-xl2 p-3 text-sm text-verde-700">
          <strong>Tap</strong> sul giocatore: non sel → <strong>Titolare</strong> → <strong>Riserva</strong> → non sel
        </div>

        {/* Filtro */}
        <input
          type="search"
          placeholder="Cerca giocatore…"
          value={filtro}
          onChange={e => setFiltro(e.target.value)}
          className="input-field"
        />

        {/* Lista giocatori */}
        <div className="space-y-2">
          {giocatoriFiltrati.map(g => (
            <GiocatoreConvocazioneCard
              key={g.id}
              giocatore={g}
              onToggle={() => toggleConvocazione(g.id)}
            />
          ))}
        </div>
      </div>

      {/* Action bar in basso */}
      <div className="fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-verde-100 px-4 py-3 pb-safe">
        <div className="flex gap-2">
          {/* PDF */}
          <button
            onClick={esportaPDF}
            disabled={totaleSel === 0}
            className="btn-ghost flex-1 py-3 text-sm disabled:opacity-50"
          >
            <FileDown className="w-4 h-4" />
            PDF
          </button>

          {/* WhatsApp */}
          <button
            onClick={condividiWhatsApp}
            disabled={totaleSel === 0}
            className="btn-ghost flex-1 py-3 text-sm text-green-700 border-green-300 disabled:opacity-50"
          >
            <Share2 className="w-4 h-4" />
            WhatsApp
          </button>

          {/* Salva */}
          <button
            onClick={salvaConvocazioni}
            disabled={saving}
            className="btn-primary flex-[2] py-3 text-sm"
          >
            {saving ? (
              <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <><Send className="w-4 h-4" /> Salva e invia</>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────────────────
// CARD GIOCATORE CONVOCAZIONE
// ──────────────────────────────────────────────────────────
function GiocatoreConvocazioneCard({
  giocatore,
  onToggle,
}: {
  giocatore: GiocatoreConvocato
  onToggle: () => void
}) {
  const stato = giocatore.ruolo_convocazione

  const bg =
    stato === 'TITOLARE' ? 'bg-verde-600 text-white' :
    stato === 'RISERVA'  ? 'bg-oro text-verde-900'   :
                           'bg-surface text-verde-600'

  const border =
    stato === 'TITOLARE' ? 'border-verde-600' :
    stato === 'RISERVA'  ? 'border-oro'        :
                           'border-verde-100'

  return (
    <button
      onClick={onToggle}
      className={`
        w-full flex items-center gap-3 p-3 rounded-xl2 border-2
        transition-all duration-150 active:scale-98 shadow-card
        ${bg} ${border}
      `}
    >
      {/* Avatar */}
      <div className={`
        relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0
        ${stato ? 'ring-2 ring-white ring-offset-1' : 'bg-verde-100'}
      `}>
        {giocatore.foto_url ? (
          <Image src={giocatore.foto_url} alt="" fill className="object-cover" />
        ) : (
          <div className={`w-full h-full flex items-center justify-center font-bold text-sm
            ${stato === 'TITOLARE' ? 'text-white' : stato === 'RISERVA' ? 'text-verde-900' : 'text-verde-600'}`}>
            {giocatore.nome[0]}{giocatore.cognome[0]}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 text-left min-w-0">
        <p className="font-bold truncate text-sm">
          {giocatore.cognome} {giocatore.nome}
        </p>
        <p className={`text-xs truncate ${stato ? 'opacity-80' : 'text-muted'}`}>
          {giocatore.numero_maglia ? `#${giocatore.numero_maglia} · ` : ''}{giocatore.ruolo ?? '—'}
        </p>
      </div>

      {/* Ruolo badge */}
      <div className="flex-shrink-0">
        {stato === 'TITOLARE' && (
          <span className="flex items-center gap-1 text-xs font-bold text-verde-100">
            <Star className="w-4 h-4 fill-oro text-oro" /> TITOLARE
          </span>
        )}
        {stato === 'RISERVA' && (
          <span className="flex items-center gap-1 text-xs font-bold text-verde-700">
            <User className="w-4 h-4" /> RISERVA
          </span>
        )}
        {!stato && (
          <div className="w-8 h-8 rounded-full border-2 border-dashed border-verde-200 flex items-center justify-center">
            <span className="text-verde-300 text-lg leading-none">+</span>
          </div>
        )}
      </div>
    </button>
  )
}

function ListSkeleton() {
  return (
    <div className="p-4 space-y-3">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="skeleton h-16 rounded-xl2" />
      ))}
    </div>
  )
}
