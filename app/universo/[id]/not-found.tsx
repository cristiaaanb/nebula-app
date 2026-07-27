import Link from "next/link";

export default function UniversoNotFound() {
  return (
    <main className="min-h-screen bg-[#030014] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] text-white flex flex-col items-center justify-center p-8 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-md">
        <h1 className="text-4xl font-extrabold tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-purple-400 mb-4">
          UNIVERSO NON TROVATO
        </h1>
        <p className="text-indigo-200/60 text-sm leading-relaxed mb-10">
          Questo universo non esiste, è stato distrutto, oppure non fa parte della tua galassia.
        </p>
        <Link
          href="/"
          className="bg-white/5 border border-white/10 text-white px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-indigo-500/20 hover:border-indigo-400/50 hover:text-indigo-300 transition-all duration-300"
        >
          Torna alla Plancia
        </Link>
      </div>
    </main>
  );
}
