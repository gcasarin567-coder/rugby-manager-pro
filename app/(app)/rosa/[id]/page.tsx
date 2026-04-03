'use client'

// ============================================================
// RUGBY MANAGER PRO — Scheda Giocatore
// Route: /rosa/[id]
// ============================================================

import { useEffect, useState, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { toast } from 'sonner'
import { format, parseISO, differenceInYears } from 'date-fns'
import { it } from 'date-fns/locale'
import Image from 'next/image'
import {
  ChevronLeft, Camera, Phone, Mail, Edit2, Save, X,
  Trophy, CheckCircle2, AlertTriangle, ShieldAlert
} from 'lucide-react'
import type { Giocatore, StatisticheGiocatore } from '@/lib/types'

export default function SchedaGiocatorePage() {
  const params   = useParams()
  const router   = useRouter()
  const supabase = createClient()
  const { isStaff, user } = useAuth()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const giocatoreId = params.id as string

  const [giocatore, setGiocatore] = useState<Giocatore | null>(null)
  const [stats,     setStats]     = useState<StatisticheGiocatore | null>(null)
  const [loading,   setLoading]   = useState(true)
  const [editing,   setEditing]   = useState(false)
  const [saving,    setSaving]    = useState(false)
  const [uploading, setUploading] = useState(false)
  const [form,      setForm]      = useState<Partial<Giocatore>>({})

  useEffect(() => {
    async function fetch() {
      const [{ data: g }, { data: s }] = await Promise.all([
        supabase.from('giocatori').select('*').eq('id', giocatoreId).single(),
        supabase.from('statistiche_giocatori').select('*').eq('id', giocatoreId).single(),
      ])
      setGiocatore(g)
      setStats(s)
      setForm(g ?? {})
      setLoading(false)
    }
    fetch()
  }, [supabase, giocatoreId])

  // Upload foto
  const handleFotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !giocatore) return
    setUploading(true)
    try {
      const ext  = file.name.split('.').pop()
      const path = `${giocatoreId}.${ext}`
      const { error: upErr } = await supabase.storage
        .from('foto-giocatori')
        .upload(path, file, { upsert: true })
      if (upErr) throw upErr

      const { data: { publicUrl } } = supabase.storage
        .from('foto-giocatori')
        .getPublicUrl(path)

      await supabase.from('giocatori').update({ foto_url: publicUrl }).eq('id', giocatoreId)
      setGiocatore(prev => prev ? { ...prev, foto_url: publicUrl } : prev)
      toast.success('Foto aggiornata!')
    } catch {
      toast.error('Errore caricamento foto')
    }
    setUploading(false)
  }

  // Salva modifiche
  const salva = async () => {
    setSaving(true)
    const { error } = await supabase
      .from('giocatori')
      .update({
        nome:           form.nome,
        cognome:        form.cognome,
        ruolo:          form.ruolo,
        numero_maglia:  form.numero_maglia,
        telefono:       form.telefono,
        email:          form.email,
        data_nascita:   form.data_nascita,
        note_mediche:   form.note_mediche,
      })
      .eq('id', giocatoreId)
    if (error) {
      toast.error('Errore nel salvataggio')
    } else {
      setGiocatore(prev => prev ? { ...prev, ...form } : prev)
      setEditing(false)
      toast.success('Dati salvati!')
    }
    setSaving(false)
  }

  if (loading) return (
    <div className="p-4 space-y-4">
      <div className="skeleton h-48 rounded-xl2" />
      <div className="skeleton h-32 rounded-xl2" />
      <div className="skeleton h-24 rounded-xl2" />
    </div>
  )

  if (!giocatore) return (
    <div className="p-8 text-center text-muted">Giocatore non trovato</div>
  )

  const eta = giocatore.data_nascita
    ? differenceInYears(new Date(), parseISO(giocatore.data_nascita))
    : null

  return (
    <div className="animate-fade-in pb-8">
      {/* Header con foto */}
      <div className="relative bg-verde-600 pt-12 pb-16 px-4">
        <button onClick={() => router.back()} className="absolute top-3 left-4 text-white p-1">
          <ChevronLeft className="w-6 h-6" />
        </button>

        {isStaff && (
          <button
            onClick={() => editing ? salva() : setEditing(true)}
            className="absolute top-3 right-4 text-white flex items-center gap-1 text-sm font-semibold"
          >
            {editing ? <><Save className="w-4 h-4" /> Salva</> : <><Edit2 className="w-4 h-4" /> Modifica</>}
          </button>
        )}

        <div className="flex items-end gap-4">
          {/* Avatar + upload */}
          <div className="relative">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-verde-700 border-4 border-white shadow-card">
              {giocatore.foto_url ? (
                <Image src={giocatore.foto_url} alt="" fill className="object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl font-bold text-white">
                  {giocatore.nome[0]}{giocatore.cognome[0]}
                </div>
              )}
            </div>
            {isStaff && (
              <>
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="absolute -bottom-2 -right-2 w-8 h-8 bg-oro rounded-full flex items-center justify-center shadow"
                >
                  {uploading
                    ? <span className="w-4 h-4 border-2 border-verde-900 border-t-transparent rounded-full animate-spin" />
                    : <Camera className="w-4 h-4 text-verde-900" />
                  }
                </button>
                <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFotoUpload} />
              </>
            )}
          </div>

          <div className="text-white pb-1">
            <h2 className="font-display text-2xl font-bold leading-tight">
              {giocatore.cognome}<br />{giocatore.nome}
            </h2>
            <div className="flex items-center gap-2 mt-1">
              {giocatore.numero_maglia && (
                <span className="bg-oro text-verde-900 text-xs font-bold px-2 py-0.5 rounded-full">
                  #{giocatore.numero_maglia}
                </span>
              )}
              <span className="text-verde-200 text-sm">{giocatore.ruolo ?? '—'}</span>
              {eta && <span className="text-verde-200 text-sm">· {eta} anni</span>}
            </div>
          </div>
        </div>
      </div>

      {/* Statistiche */}
      {stats && (
        <div className="mx-4 -mt-8 relative z-10">
          <div className="card grid grid-cols-4 gap-2 text-center">
            <StatCell icona="✅" valore={stats.presenze_allenamento} label="Presenze" colore="text-green-700" />
            <StatCell icona="🏉" valore={stats.mete} label="Mete" colore="text-oro-600" />
            <StatCell icona="🟡" valore={stats.cartellini_gialli} label="Gialli" colore="text-yellow-700" />
            <StatCell icona="🔴" valore={stats.cartellini_rossi} label="Rossi" colore="text-red-700" />
          </div>
          <div className="card mt-2 text-center">
            <p className="text-3xl font-display font-bold text-verde-600">{stats.punti_totali}</p>
            <p className="text-xs text-muted mt-0.5">Punti totali segnati</p>
            <div className="flex justify-center gap-4 mt-2 text-xs text-muted">
              <span>🏉 {stats.mete} mete ×5</span>
              <span>✅ {stats.trasformazioni} trasf. ×2</span>
              <span>🎯 {stats.calci_piazzati} piazzati ×3</span>
            </div>
          </div>
        </div>
      )}

      {/* Dati anagrafici */}
      <div className="mx-4 mt-4">
        <h3 className="font-display text-lg font-bold text-verde-600 mb-3">Dati personali</h3>
        <div className="card space-y-3">
          {editing ? (
            // Modalità edit
            <>
              <CampoEdit label="Nome"    value={form.nome ?? ''}    onChange={v => setForm(p => ({...p, nome: v}))} />
              <CampoEdit label="Cognome" value={form.cognome ?? ''} onChange={v => setForm(p => ({...p, cognome: v}))} />
              <CampoEdit label="Ruolo"   value={form.ruolo ?? ''}   onChange={v => setForm(p => ({...p, ruolo: v}))} />
              <CampoEdit label="Maglia"  value={String(form.numero_maglia ?? '')} onChange={v => setForm(p => ({...p, numero_maglia: parseInt(v) || null}))} type="number" />
              <CampoEdit label="Telefono" value={form.telefono ?? ''} onChange={v => setForm(p => ({...p, telefono: v}))} type="tel" />
              <CampoEdit label="Email"   value={form.email ?? ''}  onChange={v => setForm(p => ({...p, email: v}))} type="email" />
              <CampoEdit label="Data nascita" value={form.data_nascita ?? ''} onChange={v => setForm(p => ({...p, data_nascita: v}))} type="date" />
              <div>
                <label className="input-label">Note mediche</label>
                <textarea
                  value={form.note_mediche ?? ''}
                  onChange={e => setForm(p => ({...p, note_mediche: e.target.value}))}
                  className="input-field min-h-[80px] resize-none"
                  placeholder="Allergie, condizioni, ecc."
                />
              </div>
              <div className="flex gap-2 pt-1">
                <button onClick={salva} disabled={saving} className="btn-primary flex-1 py-3">
                  {saving ? '…' : 'Salva'}
                </button>
                <button onClick={() => { setEditing(false); setForm(giocatore) }} className="btn-ghost flex-1 py-3">
                  Annulla
                </button>
              </div>
            </>
          ) : (
            // Modalità visualizzazione
            <>
              <RigaInfo label="Telefono" valore={giocatore.telefono} icona={<Phone className="w-4 h-4" />} href={`tel:${giocatore.telefono}`} />
              <RigaInfo label="Email"    valore={giocatore.email}    icona={<Mail className="w-4 h-4" />}  href={`mailto:${giocatore.email}`} />
              {giocatore.data_nascita && (
                <RigaInfo
                  label="Data nascita"
                  valore={`${format(parseISO(giocatore.data_nascita), 'd MMMM yyyy', { locale: it })} (${eta} anni)`}
                />
              )}
              {giocatore.note_mediche && (
                <div className="p-3 bg-orange-50 border border-orange-200 rounded-xl flex gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-orange-700 mb-0.5">Note mediche</p>
                    <p className="text-sm text-orange-800">{giocatore.note_mediche}</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function StatCell({ icona, valore, label, colore }: { icona: string; valore: number; label: string; colore: string }) {
  return (
    <div>
      <div className="text-xl">{icona}</div>
      <div className={`font-bold text-xl ${colore}`}>{valore}</div>
      <div className="text-[10px] text-muted">{label}</div>
    </div>
  )
}

function RigaInfo({ label, valore, icona, href }: { label: string; valore?: string | null; icona?: React.ReactNode; href?: string }) {
  if (!valore) return null
  const content = (
    <div className="flex items-center gap-2">
      {icona && <span className="text-muted">{icona}</span>}
      <div>
        <p className="text-xs text-muted">{label}</p>
        <p className="text-sm font-semibold text-verde-600">{valore}</p>
      </div>
    </div>
  )
  return href ? <a href={href} className="block hover:opacity-80">{content}</a> : <div>{content}</div>
}

function CampoEdit({ label, value, onChange, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void; type?: string
}) {
  return (
    <div>
      <label className="input-label">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} className="input-field" />
    </div>
  )
}
