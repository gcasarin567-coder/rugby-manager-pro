'use client'

// ============================================================
// RUGBY MANAGER PRO — Presenze singolo allenamento
// Route: /presenze/[id]
// ============================================================

import { PresenzaAllenamento } from '../page'

export default function PresenzeSingoloPage({ params }: { params: { id: string } }) {
  return <PresenzaAllenamento allenamentoId={params.id} />
}
