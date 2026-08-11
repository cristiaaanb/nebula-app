// app/universo/[id]/esplora/page.tsx
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import EsploraClient from "./EsploraClient";

// 🚀 IL FIX DEFINITIVO CACHE: Vietiamo a Next.js di usare vecchie fotografie
export const dynamic = "force-dynamic";
export const revalidate = 0;

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EsploraPage({ params }: PageProps) {
  // 🚀 IL TUO FIX: Next.js 14/15 richiede l'await sui params!
  const { id } = await params;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll(); } } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // 🛡️ Filtriamo direttamente per user_id: se l'universo non esiste O non è
  // dell'utente loggato, la query non restituisce righe -> notFound()
  const { data: universo, error: universoError } = await supabase
    .from('universi')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (!universo) {
    console.error(`[esplora] Universo non trovato. id=${id} user_id=${user.id}`, universoError);
    notFound();
  }

  // Passiamo il dato GREZZO al client. 
  // Ci penserà EsploraClient a mostrare il Big Bang o il Canvas 3D.
  return <EsploraClient initialUniverseData={universo} />;
}