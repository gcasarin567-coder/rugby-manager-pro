import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase'

// ============================================================
// RUGBY MANAGER PRO — Auth Callback Handler
// Supabase redirige qui dopo email confirmation e OAuth
// ============================================================

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code  = searchParams.get('code')
  const next  = searchParams.get('next') ?? '/dashboard'

  if (code) {
    const supabase = createServerSupabaseClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // In caso di errore
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`)
}
