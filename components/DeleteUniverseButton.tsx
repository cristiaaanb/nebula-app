"use client";

import { useState } from "react";
import { deleteUniverseAction } from "@/app/universo/actions";

export default function DeleteUniverseButton({ universeId }: { universeId: string }) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault(); 
    e.stopPropagation();

    const confirmed = window.confirm(
      "ATTENZIONE: Stai per distruggere questo universo e tutti i file associati. L'azione è irreversibile. Procedere?"
    );
    if (!confirmed) return;

    setIsDeleting(true);
    
    try {
      const res = await deleteUniverseAction(universeId);
      if (res?.error) {
        alert("Errore sistemi di puntamento: " + res.error);
        setIsDeleting(false);
      }
    } catch (error) {
      console.error("Errore critico durante l'eliminazione:", error);
      alert("Errore di connessione. Riprova.");
      setIsDeleting(false);
    }
  };

  return (
    <button
      onClick={handleDelete}
      disabled={isDeleting}
      className="group relative flex items-center justify-center w-10 h-10 rounded-full bg-white/5 border border-white/10 text-white/40 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 transition-all duration-300 backdrop-blur-md overflow-hidden shadow-lg"
      title="Distruggi Universo"
    >
      {isDeleting ? (
        <span className="w-5 h-5 block border-2 border-red-500 border-t-transparent rounded-full animate-spin"></span>
      ) : (
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="group-hover:scale-110 transition-transform duration-300">
          <path d="M3 6h18"></path>
          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
        </svg>
      )}
    </button>
  );
}