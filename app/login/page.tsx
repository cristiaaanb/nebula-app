"use client";

import { useState } from "react";
import { loginAction, signupAction, resetPasswordAction } from "./actions";

export default function LoginPage() {
  const [authMode, setAuthMode] = useState<"login" | "signup" | "reset">("login");
  const [message, setMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // 🚀 Ripristinato l'uso di FormData come volevi tu, ma reso a prova di bomba
  const handleSubmit = async (formData: FormData) => {
    setMessage("");
    setSuccessMessage("");
    setIsLoading(true);

    try {
      let result;
      
      if (authMode === "login") {
        result = await loginAction(formData);
      } else if (authMode === "signup") {
        result = await signupAction(formData);
      } else {
        result = await resetPasswordAction(formData);
      }

      if ((result as { error?: string }).error) {
        setMessage((result as { error?: string }).error || "Errore sconosciuto.");
      } else if ((result as { success?: boolean }).success) {
        if (authMode === "reset") {
          setSuccessMessage((result as { message?: string }).message || "Operazione completata.");
        } else {
          // Se Login o Registrazione vanno a buon fine, navighiamo alla home
          window.location.href = "/";
        }
      }
    } catch (err) {
      console.error("Errore critico durante l'Auth:", err);
      setMessage("Errore di connessione ai server Nebula. Riprova.");
    } finally {
      // 🛡️ Questo blocco fa spegnere "Sincronizzazione..." SEMPRE, a prescindere da tutto.
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#030014] bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))] flex flex-col items-center justify-center p-4 relative overflow-hidden">
      
      <div className="absolute top-[-10%] left-[-10%] w-[40rem] h-[40rem] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[40rem] h-[40rem] bg-purple-600/20 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="mb-10 text-center relative z-10">
        <h1 className="text-6xl font-extrabold tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 mb-2 drop-shadow-[0_0_15px_rgba(168,85,247,0.5)]">
          NEBULA
        </h1>
        <p className="text-indigo-200/70 tracking-widest text-sm uppercase">Il tuo universo di studio</p>
      </div>

      <div className="bg-white/[0.03] backdrop-blur-xl p-8 rounded-3xl border border-white/10 w-full max-w-md shadow-[0_0_40px_rgba(99,102,241,0.1)] relative z-10">
        
        {authMode !== "reset" && (
          <div className="flex bg-black/40 rounded-xl p-1 mb-8 border border-white/5">
            <button
              type="button"
              onClick={() => { setAuthMode("login"); setMessage(""); setSuccessMessage(""); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                authMode === "login" 
                  ? "bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.2)] border border-indigo-500/30" 
                  : "text-gray-500 hover:text-white"
              }`}
            >
              Accedi
            </button>
            <button
              type="button"
              onClick={() => { setAuthMode("signup"); setMessage(""); setSuccessMessage(""); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                authMode === "signup" 
                ? "bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.2)] border border-indigo-500/30" 
                : "text-gray-500 hover:text-white"
              }`}
            >
              Registrati
            </button>
          </div>
        )}

        {authMode === "reset" && (
          <div className="mb-6 text-center">
            <h2 className="text-xl font-bold text-white mb-2">Recupero Accesso</h2>
            <p className="text-indigo-200/70 text-sm">Inserisci la tua email per ricevere il codice di ripristino.</p>
          </div>
        )}

        {/* 🚀 Qui usiamo action={handleSubmit} come nel tuo codice originale */}
        <form action={handleSubmit} className="flex flex-col gap-6">
          <div>
            <label className="text-indigo-200/70 text-xs font-semibold tracking-wider mb-2 block uppercase">Sequenza Email</label>
            <input
              type="email"
              name="email"
              className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
              placeholder="comandante@nebula.com"
              required
            />
          </div>

          {authMode !== "reset" && (
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-indigo-200/70 text-xs font-semibold tracking-wider block uppercase">Codice di Sicurezza</label>
                {authMode === "login" && (
                  <button 
                    type="button" 
                    onClick={() => { setAuthMode("reset"); setMessage(""); setSuccessMessage(""); }}
                    className="text-indigo-400 text-xs hover:text-indigo-300 transition-colors"
                  >
                    Smagnetizzato?
                  </button>
                )}
              </div>
              <input
                type="password"
                name="password"
                className="w-full bg-black/30 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                placeholder="••••••••"
                required={authMode === "login" || authMode === "signup"}
              />
            </div>
          )}

          {message && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-4 rounded-xl flex items-center gap-3 backdrop-blur-md">
              <span className="text-xl">⚠️</span>
              <p>{message}</p>
            </div>
          )}
          {successMessage && (
            <div className="bg-green-500/10 border border-green-500/30 text-green-400 text-sm p-4 rounded-xl flex items-center gap-3 backdrop-blur-md">
              <span className="text-xl">✓</span>
              <p>{successMessage}</p>
            </div>
          )}

          <div className="flex flex-col gap-3 mt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-4 rounded-xl disabled:opacity-50 transition-all duration-300 shadow-[0_0_20px_rgba(99,102,241,0.4)] hover:shadow-[0_0_30px_rgba(168,85,247,0.6)] hover:-translate-y-0.5 active:translate-y-0"
            >
              {isLoading 
                ? "Sincronizzazione..." 
                : authMode === "login"
                  ? "Avvia i Propulsori" 
                  : authMode === "signup"
                    ? "Inizia l'Esplorazione"
                    : "Invia Segnale di Recupero"}
            </button>

            {authMode === "reset" && (
              <button
                type="button"
                onClick={() => setAuthMode("login")}
                className="w-full text-indigo-300/70 text-sm font-semibold py-2 hover:text-white transition-colors"
              >
                Annulla e torna al Login
              </button>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}