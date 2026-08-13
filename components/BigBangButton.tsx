"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { inizializzaUniversoAction, getStatoUniversoAction } from "@/app/universo/actions";

const STATI_ATTIVI = ["in_corso", "estrazione_testo", "generazione_ia", "salvataggio"];

const MESSAGGI_PER_FASE: Record<string, string> = {
  in_corso: "Avvio della generazione...",
  estrazione_testo: "Analisi dei materiali caricati...",
  generazione_ia: "Costruzione delle costellazioni con l'IA...",
  salvataggio: "Salvataggio della mappa...",
};

const POLL_INTERVALLO_MS = 6000;
const STALE_DOPO_MS = 10 * 60 * 1000; // 10 minuti

function formatTempo(sec: number) {
  const m = Math.floor(sec / 60).toString().padStart(2, "0");
  const s = (sec % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

interface BigBangButtonProps {
  universoId: string;
  // 🚀 Letti dal server (page.tsx fa select('*')): se l'utente torna sulla
  // pagina a metà generazione, sappiamo subito in che fase riprendere il
  // polling invece di mostrare per un attimo il bottone "Avvia" da capo.
  initialStato?: string | null;
  initialErrore?: string | null;
}

export default function BigBangButton({ universoId, initialStato, initialErrore }: BigBangButtonProps) {
  const router = useRouter();
  const generazioneGiaAttiva = STATI_ATTIVI.includes(initialStato ?? "");

  const [fase, setFase] = useState<string>(generazioneGiaAttiva ? (initialStato as string) : "idle");
  const [error, setError] = useState(initialStato === "fallito" ? (initialErrore || "Generazione fallita.") : "");
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const elapsedIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // 🛡️ Se troviamo la generazione già 'in_corso' al mount (utente tornato dopo
  // aver chiuso la pagina), non conosciamo l'istante reale di partenza — il
  // timer di stallo riparte da qui: è un'approssimazione onesta, non un
  // timestamp letto dal database.
  const startRef = useRef<number>(Date.now());

  const isGenerating = STATI_ATTIVI.includes(fase);

  const fermaPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  const avviaPolling = () => {
    fermaPolling();
    pollIntervalRef.current = setInterval(async () => {
      // 🛡️ BackgroundTasks su Railway non sopravvive a un riavvio del processo:
      // se restiamo "in corso" troppo a lungo senza mai arrivare a
      // completato/fallito, trattiamolo come fallito e sblocchiamo il retry
      // invece di far aspettare l'utente all'infinito.
      if (Date.now() - startRef.current > STALE_DOPO_MS) {
        fermaPolling();
        setFase("fallito");
        setError("La generazione sta impiegando troppo tempo ed è stata probabilmente interrotta. Riprova.");
        return;
      }

      const result = await getStatoUniversoAction(universoId);
      if (result.error) return; // errore di rete transitorio nel polling, riproviamo al giro dopo

      const nuovaFase = result.stato || "idle";
      setFase(nuovaFase);

      if (nuovaFase === "completato") {
        fermaPolling();
        router.refresh();
      } else if (nuovaFase === "fallito") {
        fermaPolling();
        setError(result.errore || "Generazione fallita.");
      }
    }, POLL_INTERVALLO_MS);
  };

  // Se al mount la generazione risulta già attiva, riprendi subito il polling
  useEffect(() => {
    if (generazioneGiaAttiva) {
      avviaPolling();
    }
    return fermaPolling;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isGenerating) {
      elapsedIntervalRef.current = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    } else if (elapsedIntervalRef.current) {
      clearInterval(elapsedIntervalRef.current);
      elapsedIntervalRef.current = null;
    }
    return () => {
      if (elapsedIntervalRef.current) clearInterval(elapsedIntervalRef.current);
    };
  }, [isGenerating]);

  const handleBigBang = async () => {
    setError("");
    setElapsedSeconds(0);
    startRef.current = Date.now();
    setFase("in_corso");

    const result = await inizializzaUniversoAction(universoId);

    if (result?.error) {
      setFase("fallito");
      setError(result.error);
      return;
    }

    // Sia il caso "avviata ora" sia il 409 "già in corso" finiscono qui:
    // in entrambi i casi si passa al polling, senza distinguerli per l'utente.
    avviaPolling();
  };

  const messaggioCorrente = MESSAGGI_PER_FASE[fase] || "Elaborazione in corso...";

  return (
    <div className="flex flex-col items-center gap-4 my-8 relative z-50">
      {!isGenerating && (
        <button
          onClick={handleBigBang}
          className="group relative px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl font-bold text-white shadow-[0_0_40px_rgba(99,102,241,0.4)] hover:shadow-[0_0_60px_rgba(168,85,247,0.6)] hover:-translate-y-1 transition-all duration-300 overflow-hidden"
        >
          {/* Effetto riflesso sul bottone */}
          <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"></div>

          <div className="relative z-10 flex items-center gap-3 text-lg">
            <span className="text-2xl">🌌</span> {fase === "fallito" ? "Riprova" : "Avvia Big Bang (Crea Mappa)"}
          </div>
        </button>
      )}

      {isGenerating && (
        <div className="flex flex-col items-center gap-3 w-full max-w-xs animate-fade-in">
          <span className="w-5 h-5 block border-2 border-white border-t-transparent rounded-full animate-spin"></span>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full w-1/3 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full animate-[loading-bar_1.8s_ease-in-out_infinite]" />
          </div>
          <p className="text-white/50 text-xs text-center">{messaggioCorrente}</p>
          <p className="text-white/30 text-[10px] uppercase tracking-widest text-center">
            {formatTempo(elapsedSeconds)} — documenti corposi richiedono in genere 3-5 minuti
          </p>
          <p className="text-white/40 text-[11px] text-center max-w-[240px] leading-relaxed">
            Puoi chiudere questa pagina: la generazione continua in background e troverai l'universo pronto al tuo ritorno.
          </p>
        </div>
      )}

      {error && !isGenerating && (
        <div className="text-red-400 text-sm bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20 backdrop-blur-md max-w-sm text-center">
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
