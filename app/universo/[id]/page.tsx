// app/universo/[id]/page.tsx
import Link from "next/link";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import { caricaMaterialeAction, salvaLinkAction } from "../actions";
import MaterialiGrid from "./MaterialiGrid";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function DettaglioUniverso({ params }: PageProps) {
  const { id } = await params;
  const cookieStore = await cookies();
  
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch (error) {
            // Ignora l'errore se chiamato da un Server Component
          }
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // 🛡️ Filtriamo direttamente per user_id: se l'universo non esiste O non è
  // dell'utente loggato, la query non restituisce righe -> notFound()
  const { data: universo } = await supabase
    .from('universi')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single();

  if (!universo) {
    notFound();
  }

  const { data: materiali } = await supabase.from('materiali').select('*').eq('universo_id', id).order('created_at', { ascending: false });

  return (
    <main className="min-h-screen bg-[#030014] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] text-white p-8 relative overflow-hidden">
      
      {/* Background Glow corretto (solo div, niente motion se non installato) */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-6xl mx-auto relative z-10">
        <Link href="/" className="inline-flex items-center text-indigo-300/70 hover:text-white text-sm font-semibold mb-8 transition-colors">
          <span className="mr-2">←</span> Torna alla Plancia
        </Link>

        <div className="mb-12 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <h1 className="text-5xl font-extrabold tracking-tight text-white mb-2">{universo.nome}</h1>
            <p className="text-indigo-200/60 text-sm tracking-widest uppercase">{universo.descrizione || "Archivio Materiali"}</p>
          </div>
          
          <div className="flex items-center gap-4">
            <span className="bg-white/10 px-4 py-2 rounded-full text-xs font-bold border border-white/10">
              {materiali?.length || 0} Elementi
            </span>
            
            <Link href={`/universo/${universo.id}/esplora`}>
              <button className="group relative inline-flex items-center justify-center px-6 py-2 text-sm font-bold text-white transition-all duration-300 bg-indigo-600/80 border border-indigo-400/50 rounded-full hover:bg-indigo-500 hover:shadow-[0_0_30px_rgba(99,102,241,0.6)] hover:scale-105 backdrop-blur-sm overflow-hidden">
                <span className="relative flex items-center gap-2">
                  <span className="group-hover:animate-bounce">🚀</span> Inizializza Spazio 3D
                </span>
              </button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* COLONNA SINISTRA: Input Zone */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white/[0.03] backdrop-blur-xl p-6 rounded-3xl border border-white/10 flex flex-col gap-6">
              
              {/* Form Carica File */}
              <form
                action={async (formData: FormData) => {
                  "use server";
                  await caricaMaterialeAction(formData);
                }}
                className="flex flex-col gap-3 p-5 bg-black/40 border border-white/5 rounded-2xl hover:border-indigo-500/50 transition-all group/form"
              >
                <input type="hidden" name="universo_id" value={universo.id} />
                <label className="text-xs text-indigo-300 font-bold uppercase tracking-wider flex items-center gap-2">
                  <span className="text-lg">📄</span> Carica File Locale
                </label>
                <input 
                  type="file" 
                  name="file" 
                  required 
                  className="text-xs text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-indigo-500/20 file:text-indigo-400 hover:file:bg-indigo-500/30 cursor-pointer" 
                />
                <button type="submit" className="w-full mt-2 bg-indigo-600/80 hover:bg-indigo-500 text-white text-xs font-bold py-3 rounded-xl transition-all shadow-lg shadow-indigo-500/10">
                  INVIA ALLO SPAZIO
                </button>
              </form>

              {/* Form Inserisci Link */}
              <form
                action={async (formData: FormData) => {
                  "use server";
                  await salvaLinkAction(formData);
                }}
                className="flex flex-col gap-3 p-5 bg-black/40 border border-white/5 rounded-2xl hover:border-purple-500/50 transition-all group/form"
              >
                <input type="hidden" name="universo_id" value={universo.id} />
                <label className="text-xs text-purple-300 font-bold uppercase tracking-wider flex items-center gap-2">
                  <span className="text-lg">🔗</span> Inserisci Link Web
                </label>
                <input 
                  type="text" 
                  name="nome_file" 
                  placeholder="Esempio: Documentazione React" 
                  required 
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500/50 transition-all"
                />
                <input 
                  type="url" 
                  name="url" 
                  placeholder="https://..." 
                  required 
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-1 focus:ring-purple-500/50 transition-all"
                />
                <button type="submit" className="w-full mt-2 bg-purple-600/80 hover:bg-purple-500 text-white text-xs font-bold py-3 rounded-xl transition-all shadow-lg shadow-purple-500/10">
                  ANCORA LINK
                </button>
              </form>

            </div>
          </div>

          {/* COLONNA DESTRA: Visualizzazione Materiali */}
          <div className="lg:col-span-2">
            <div className="bg-white/[0.02] border border-white/5 rounded-3xl p-8 min-h-[400px]">
              <MaterialiGrid materiali={materiali || []} universoId={universo.id} />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}