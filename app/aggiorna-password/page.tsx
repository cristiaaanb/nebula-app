"use client";

import { useState } from "react";
import { updatePasswordAction } from "../login/actions"; // Assicurati che il percorso sia corretto in base alle tue cartelle

export default function AggiornaPasswordPage() {
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (formData: FormData) => {
    setMessage("");
    setIsLoading(true);

    const result = await updatePasswordAction(formData);

    if ("error" in result) {
      setMessage(result.error);
      setIsLoading(false);
    } else {
      setSuccess(true);
      setIsLoading(false);
      // Dopo 3 secondi lo rimandiamo alla home loggato
      setTimeout(() => {
        window.location.href = "/";
      }, 3000);
    }
  };

  return (
    <main className="min-h-screen bg-[#030014] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      {/* Orbite luminose di background (Stesso stile del login) */}
      <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="mb-10 text-center relative z-10">
        <h1 className="text-4xl font-extrabold tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mb-2 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]">
          RIPRISTINO SISTEMI
        </h1>
        <p className="text-indigo-200/70 tracking-widest text-sm uppercase">Imposta il nuovo codice di accesso</p>
      </div>

      <div className="bg-white/[0.03] backdrop-blur-xl p-8 rounded-3xl border border-white/10 w-full max-w-md shadow-[0_0_40px_rgba(99,102,241,0.1)] relative z-10">
        
        {success ? (
          <div className="text-center py-6">
            <div className="text-5xl mb-4">🟢</div>
            <h2 className="text-2xl font-bold text-white mb-2">Codice Aggiornato!</h2>
            <p className="text-indigo-200/70">I sistemi sono di nuovo operativi.<br/>Reindirizzamento al ponte di comando...</p>
          </div>
        ) : (
          <form action={handleSubmit} className="flex flex-col gap-6">
            <div>
              <label className="text-indigo-200/70 text-xs font-semibold tracking-wider mb-2 block uppercase">Nuovo Codice di Sicurezza</label>
              <input
                type="password"
                name="password"
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            <div>
              <label className="text-indigo-200/70 text-xs font-semibold tracking-wider mb-2 block uppercase">Conferma Codice</label>
              <input
                type="password"
                name="confirmPassword"
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            {message && (
              <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-4 rounded-xl flex items-center gap-3 backdrop-blur-md">
                <span className="text-xl">⚠️</span>
                <p>{message}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl disabled:opacity-50 transition-all duration-300 shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(168,85,247,0.6)] hover:-translate-y-0.5 active:translate-y-0"
            >
              {isLoading ? "Riallineamento in corso..." : "Salva e Accedi"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}