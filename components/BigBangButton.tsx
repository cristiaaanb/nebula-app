"use client";

import { useState, useEffect, useRef } from "react";
import { inizializzaUniversoAction } from "@/app/universo/actions";

// 🛡️ Nessun progresso reale disponibile dal backend (è una singola chiamata
// bloccante): messaggi rotanti + tempo trascorso servono solo a comunicare
// che l'app è viva e non bloccata durante un'attesa che può durare minuti.
const MESSAGGI_ATTESA = [
  "Analisi dei materiali caricati...",
  "Costruzione delle costellazioni...",
  "Posizionamento dei pianeti...",
  "Rifinitura degli ultimi dettagli...",
];

function formatTempo(sec: number) {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function BigBangButton({ universoId }: { universoId: string }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isGenerating) {
      setElapsedSeconds(0);
      intervalRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isGenerating]);

  const handleBigBang = async () => {
    setIsGenerating(true);
    setError("");

    try {
      const result = await inizializzaUniversoAction(universoId);

      if (result?.error) {
        setError(result.error);
      }
      // Se ha successo, non serve fare nulla! L'azione server chiama revalidatePath,
      // quindi la pagina si ricaricherà da sola svelando lo spazio 3D.
    } catch (err) {
      setError("Errore di comunicazione interstellare. Verifica che Python sia acceso.");
    } finally {
      setIsGenerating(false);
    }
  };

  const messaggioCorrente = MESSAGGI_ATTESA[Math.min(Math.floor(elapsedSeconds / 8), MESSAGGI_ATTESA.length - 1)];

  return (
    <div className="flex flex-col items-center gap-4 my-8 relative z-50">
      <button
        onClick={handleBigBang}
        disabled={isGenerating}
        className="group relative px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl font-bold text-white shadow-[0_0_40px_rgba(99,102,241,0.4)] hover:shadow-[0_0_60px_rgba(168,85,247,0.6)] hover:-translate-y-1 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
      >
        {/* Effetto riflesso sul bottone */}
        <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"></div>

        <div className="relative z-10 flex items-center gap-3 text-lg">
          {isGenerating ? (
            <>
              <span className="w-5 h-5 block border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              Generazione in corso...
            </>
          ) : (
            <>
              <span className="text-2xl">🌌</span> Avvia Big Bang (Crea Mappa)
            </>
          )}
        </div>
      </button>

      {isGenerating && (
        <div className="flex flex-col items-center gap-2 w-full max-w-xs animate-fade-in">
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full w-1/3 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full animate-[loading-bar_1.8s_ease-in-out_infinite]" />
          </div>
          <p className="text-white/50 text-xs text-center">{messaggioCorrente}</p>
          <p className="text-white/30 text-[10px] uppercase tracking-widest">
            {formatTempo(elapsedSeconds)} — può richiedere alcuni minuti, non chiudere la pagina
          </p>
        </div>
      )}

      {error && (
        <div className="text-red-400 text-sm bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20 backdrop-blur-md">
          ⚠️ {error}
        </div>
      )}

      <style jsx>{`
        @keyframes loading-bar {
          0% { transform: translateX(-100%); }
          50% { transform: translateX(150%); }
          100% { transform: translateX(150%); }
        }
      `}</style>
    </div>
  );
}