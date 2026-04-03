'use client'

// Route: /convocazioni/[id]
import { ConvocazionePartita } from '../page'

export default function ConvocazionePartitaPage({ params }: { params: { id: string } }) {
  return <ConvocazionePartita partitaId={params.id} />
}
