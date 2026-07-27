import Link from "next/link";
import { creaUniversoAction } from "../actions";

export default function NuovoUniversoPage() {
  return (
    <main className="min-h-screen bg-[#030014] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] text-white p-8 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-3xl mx-auto relative z-10">
        <Link href="/" className="inline-flex items-center text-indigo-300/70 hover:text-white text-sm font-semibold mb-8 transition-colors">
          <span className="mr-2">←</span> Torna alla Plancia
        </Link>

        <div className="mb-10">
          <h1 className="text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 mb-4">
            Forgia un Universo
          </h1>
          <p className="text-indigo-200/60">Dai un nome al tuo nuovo spazio di studio. Qui potrai caricare appunti, slide e materiali.</p>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-xl p-8 rounded-3xl border border-white/10 shadow-[0_0_40px_rgba(99,102,241,0.05)]">
          {/* IL FORM ORA USA L'AZIONE DEL SERVER */}
          <form action={creaUniversoAction} className="flex flex-col gap-6">
            <div>
              <label className="text-indigo-200/70 text-xs font-semibold tracking-wider mb-2 block uppercase">Nome Universo</label>
              <input
                type="text"
                name="nome"
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-4 text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all text-lg"
                placeholder="Es: Analisi 1, Storia Contemporanea..."
                required
              />
            </div>

            <div>
              <label className="text-indigo-200/70 text-xs font-semibold tracking-wider mb-2 block uppercase">Descrizione (Opzionale)</label>
              <textarea
                name="descrizione"
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-4 text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 min-h-[120px]"
                placeholder="Breve descrizione di cosa conterrà questo universo..."
              />
            </div>

            <div>
              <label className="text-indigo-200/70 text-xs font-semibold tracking-wider mb-3 block uppercase">Tema Spaziale</label>
              <div className="grid grid-cols-3 gap-3">
                <label className="cursor-pointer">
                  <input type="radio" name="tema" value="default" defaultChecked className="peer sr-only" />
                  <div className="flex flex-col items-center gap-2 py-4 rounded-xl border border-white/10 bg-black/30 peer-checked:border-indigo-400 peer-checked:bg-indigo-500/10 transition-all">
                    <span className="w-6 h-6 rounded-full" style={{ background: "#6366f1" }} />
                    <span className="text-xs text-white/70">Nebula Blu</span>
                  </div>
                </label>
                <label className="cursor-pointer">
                  <input type="radio" name="tema" value="gold" className="peer sr-only" />
                  <div className="flex flex-col items-center gap-2 py-4 rounded-xl border border-white/10 bg-black/30 peer-checked:border-yellow-400 peer-checked:bg-yellow-500/10 transition-all">
                    <span className="w-6 h-6 rounded-full" style={{ background: "#facc15" }} />
                    <span className="text-xs text-white/70">Nebula Oro</span>
                  </div>
                </label>
                <label className="cursor-pointer">
                  <input type="radio" name="tema" value="purple" className="peer sr-only" />
                  <div className="flex flex-col items-center gap-2 py-4 rounded-xl border border-white/10 bg-black/30 peer-checked:border-purple-400 peer-checked:bg-purple-500/10 transition-all">
                    <span className="w-6 h-6 rounded-full" style={{ background: "#c084fc" }} />
                    <span className="text-xs text-white/70">Nebula Viola</span>
                  </div>
                </label>
              </div>
            </div>

            <button type="submit" className="mt-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl transition-all shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(168,85,247,0.6)]">
              Genera Spazio
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}