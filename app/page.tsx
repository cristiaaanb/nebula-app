import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";
import { logoutAction } from "./login/actions";
import { getProfiloAction } from "./universo/actions";
import Link from "next/link";
import DeleteUniverseButton from "@/components/DeleteUniverseButton"; // 🚀 Importiamo il nostro componente esplosivo

export default async function Home() {
  const cookieStore = await cookies();
  
  // 1. Connessione diretta a Supabase
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll(); } } }
  );

  // 2. Chi sei in questa sessione?
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // 3. DATI REALI: Peschiamo SOLO gli universi creati da te
  const { data: universi } = await supabase
    .from('universi')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const profilo = await getProfiloAction();

  return (
    <main className="min-h-screen bg-[#030014] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] text-white p-8 overflow-hidden relative">
      
      {/* Sfondo Spaziale */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Header con i dati della TUA sessione */}
      <div className="relative max-w-6xl mx-auto flex justify-between items-center mb-16 bg-white/[0.03] backdrop-blur-xl border border-white/10 p-6 rounded-3xl shadow-2xl">
        <div>
          <h1 className="text-4xl font-extrabold tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400">
            NEBULA
          </h1>
          <p className="text-indigo-200/60 text-sm font-medium tracking-wide">Controllo Missione</p>
        </div>
        
        <div className="flex items-center gap-6">
          <Link
            href="/profilo"
            className="hidden md:flex items-center gap-3 group hover:bg-white/5 rounded-full pr-3 pl-1 py-1 -my-1 transition-colors"
          >
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
              <span className="text-gray-300 text-sm font-medium group-hover:text-white transition-colors">{user.email}</span>
            </div>
            {profilo && (
              <span className="flex items-center gap-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full">
                Lv. {profilo.livello} · {profilo.xpTotali} XP
              </span>
            )}
          </Link>
          <form action={logoutAction}>
            <button 
              type="submit"
              className="bg-white/5 border border-white/10 text-white px-6 py-2 rounded-full text-xs font-bold hover:bg-red-500/20 hover:border-red-500/50 hover:text-red-400 transition-all duration-300"
            >
              DISCONNETTI
            </button>
          </form>
        </div>
      </div>

      {/* La griglia con i TUOI veri universi */}
      <div className="relative max-w-6xl mx-auto">
        <h2 className="text-2xl font-semibold mb-8 text-white/90">I tuoi Universi</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Card FISSA: Crea Nuovo */}
          <Link href="/universo/nuovo" className="group h-56 bg-white/[0.02] border border-dashed border-white/20 rounded-3xl p-8 flex flex-col items-center justify-center hover:bg-white/[0.04] hover:border-indigo-400/60 hover:shadow-[0_0_40px_rgba(99,102,241,0.15)] transition-all duration-500 cursor-pointer">
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mb-4 group-hover:bg-indigo-500/20 group-hover:border-indigo-400/40 transition-all duration-500 shadow-[0_0_15px_rgba(99,102,241,0.1)]">
              <div className="text-3xl text-indigo-400 group-hover:scale-110 group-hover:rotate-12 transition-transform duration-500">✨</div>
            </div>
            <h3 className="text-lg font-bold text-white/90">Espandi la Galassia</h3>
            <p className="text-gray-500 text-sm text-center mt-2">Inizializza un nuovo ecosistema</p>
          </Link>

          {/* GENERAZIONE DINAMICA: Peschiamo dal DB */}
          {universi?.length === 0 && (
             <div className="col-span-2 h-56 flex items-center justify-center border border-white/5 bg-white/[0.01] rounded-3xl">
               <p className="text-gray-500 text-sm">Nessun universo rilevato. Avvia i propulsori.</p>
             </div>
          )}

          {universi?.map((universo) => (
            <div key={universo.id} className="group h-56 bg-[#0a0a14] border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-purple-500/40 hover:shadow-[0_0_40px_rgba(168,85,247,0.15)] transition-all duration-500 relative overflow-hidden">
              
              {/* Sfumature interne dinamiche */}
              <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 via-transparent to-indigo-500/5 opacity-50 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
              <div className="absolute -top-24 -right-24 w-48 h-48 bg-purple-500/10 rounded-full blur-3xl group-hover:bg-purple-500/20 transition-colors duration-700 pointer-events-none"></div>

              {/* 🛡️ LAYER 3: Intestazione (Badge + Bottone Delete) */}
              <div className="flex justify-between items-start relative z-30">
                 {/* Badge Online */}
                 <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-sm pointer-events-none">
                    <div className="w-1.5 h-1.5 bg-purple-400 rounded-full shadow-[0_0_8px_rgba(168,85,247,1)] animate-pulse"></div>
                    <span className="text-[9px] font-semibold tracking-widest text-purple-200/70 uppercase">Online</span>
                 </div>
                 
                 <DeleteUniverseButton universeId={universo.id} />
              </div>

              {/* 🛡️ LAYER 1: Il Link (Spalmato su tutta la card) */}
              <Link href={`/universo/${universo.id}`} className="absolute inset-0 z-10" />
              
              {/* 🛡️ LAYER 2: Contenuto Testuale */}
              <div className="relative z-20 pointer-events-none mt-auto">
                <h3 className="text-2xl font-bold text-white group-hover:text-purple-300 transition-colors truncate mb-1">
                  {universo.nome}
                </h3>
                <p className="text-gray-400 text-sm line-clamp-2 leading-relaxed">
                  {universo.descrizione || "Nessuna descrizione registrata nei log. Entra per esplorare."}
                </p>
              </div>
            </div>
          ))}

        </div>
      </div>
    </main>
  );
}