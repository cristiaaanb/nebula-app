import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getProfiloAction } from "../universo/actions";

export default async function ProfiloPage() {
  const cookieStore = await cookies();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll(); } } }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profilo = await getProfiloAction();
  const xpTotali = profilo?.xpTotali || 0;
  const livello = profilo?.livello || 1;
  const numeroUniversi = profilo?.numeroUniversi || 0;
  const streak = profilo?.streak || 0;

  // Barra di progresso verso il prossimo livello (100 XP per livello)
  const xpNelLivello = xpTotali % 100;

  return (
    <main className="min-h-screen bg-[#030014] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] text-white p-8 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-3xl mx-auto relative z-10">
        <Link href="/" className="inline-flex items-center text-indigo-300/70 hover:text-white text-sm font-semibold mb-8 transition-colors">
          <span className="mr-2">←</span> Torna alla Plancia
        </Link>

        <div className="mb-10">
          <h1 className="text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 mb-2">
            Profilo
          </h1>
          <p className="text-indigo-200/60 text-sm">{user.email}</p>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-xl p-8 rounded-3xl border border-white/10 shadow-[0_0_40px_rgba(99,102,241,0.05)] mb-6">
          <div className="flex items-center justify-between mb-3">
            <span className="text-indigo-200/70 text-xs font-semibold tracking-wider uppercase">Livello {livello}</span>
            <span className="text-gray-400 text-xs">{xpTotali} XP totali</span>
          </div>
          <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all"
              style={{ width: `${xpNelLivello}%` }}
            />
          </div>
          <p className="text-gray-500 text-[11px] mt-2">{xpNelLivello} / 100 XP per il livello {livello + 1}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="bg-white/[0.03] backdrop-blur-xl p-6 rounded-3xl border border-white/10">
            <span className="text-3xl">🌌</span>
            <p className="text-3xl font-bold text-white mt-3">{numeroUniversi}</p>
            <p className="text-gray-500 text-xs uppercase tracking-wider mt-1">Universi creati</p>
          </div>
          <div className="bg-white/[0.03] backdrop-blur-xl p-6 rounded-3xl border border-white/10">
            <span className="text-3xl">🔥</span>
            <p className="text-3xl font-bold text-white mt-3">{streak}</p>
            <p className="text-gray-500 text-xs uppercase tracking-wider mt-1">
              {streak === 1 ? "Giorno consecutivo" : "Giorni consecutivi"}
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
