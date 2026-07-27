"use client";

import { useState } from "react";
import { inizializzaUniversoAction } from "@/app/universo/actions";

// 🛡️ Mappa esplicita tema universo -> colore hex inviato al backend Python
// (stesso tema scelto in creazione, non più un valore hardcoded)
const TEMA_TO_HEX: Record<string, string> = {
  default: "#6366f1",
  gold: "#facc15",
  purple: "#c084fc",
};

export default function BigBangButton({ universoId, tema = "default" }: { universoId: string, tema?: string }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");

  const handleBigBang = async () => {
    setIsGenerating(true);
    setError("");

    try {
      const themeColor = TEMA_TO_HEX[tema] || TEMA_TO_HEX.default;
      const result = await inizializzaUniversoAction(universoId, themeColor);
      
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
              Analisi PDF in corso...
            </>
          ) : (
            <>
              <span className="text-2xl">🌌</span> Avvia Big Bang (Crea Mappa)
            </>
          )}
        </div>
      </button>

      {error && (
        <div className="text-red-400 text-sm bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20 backdrop-blur-md">
          ⚠️ {error}
        </div>
      )}
    </div>
  );
}