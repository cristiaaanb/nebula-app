import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// 🛡️ Whitelist dei soli path interni verso cui questo redirect può puntare.
// Non fidarsi mai del parametro "next" in arrivo dalla query string: senza
// whitelist un attaccante potrebbe costruire un link che sembra puntare al
// nostro dominio ma reindirizza altrove dopo il login (open redirect/phishing).
const ALLOWED_NEXT_PATHS = ['/', '/aggiorna-password']

function resolveNext(rawNext: string | null): string {
  if (rawNext && ALLOWED_NEXT_PATHS.includes(rawNext)) return rawNext
  return '/'
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = resolveNext(searchParams.get('next'))

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options)
              )
            } catch (error) {}
          },
        },
      }
    )
    // Questo comando scambia il codice della mail con un Cookie di sessione sicuro!
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  // Se qualcosa va storto, rimandiamo al login con un errore
  return NextResponse.redirect(`${origin}/login?error=InvalidToken`)
}