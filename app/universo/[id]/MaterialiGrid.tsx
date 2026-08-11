"use client";

import { useState, useTransition } from "react";
import { eliminaMaterialeAction, getMaterialeUrlAction } from "@/app/universo/actions";

type Materiale = {
  id: string;
  universo_id: string;
  nome_file: string;
  tipo: string;
  url: string | null;
  percorso_file: string | null;
};

export default function MaterialiGrid({ materiali, universoId }: { materiali: Materiale[], universoId: string }) {
  const [isDragging, setIsDragging] = useState(false);
  const [menuApertoId, setMenuApertoId] = useState<string | null>(null);
  const [aprendoId, setAprendoId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleElimina = (id: string) => {
    startTransition(() => {
      eliminaMaterialeAction(id, universoId);
    });
  };

  const handleApri = async (id: string) => {
    setAprendoId(id);
    try {
      const risultato = await getMaterialeUrlAction(id);
      if (risultato.success && risultato.url) {
        window.open(risultato.url, "_blank", "noopener,noreferrer");
      } else {
        console.error("Errore apertura materiale:", risultato.error);
      }
    } finally {
      setAprendoId(null);
    }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer?.setData("text/plain", id);
    setIsDragging(true);
    setMenuApertoId(null);
  };

  const handleDragEnd = () => setIsDragging(false);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const id = e.dataTransfer?.getData("text/plain");
    if (id) handleElimina(id);
  };

  if (!materiali || materiali.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center mt-20">
        <div className="w-20 h-20 bg-indigo-500/10 rounded-full flex items-center justify-center mb-4">
          <span className="text-4xl opacity-50">🕳️</span>
        </div>
        <h3 className="text-xl font-bold text-white/80 mb-2">Spazio Vuoto</h3>
        <p className="text-gray-500 text-sm max-w-sm">Nessun materiale rilevato. Usa i pannelli per iniettare file o link.</p>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[400px]">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {materiali.map((mat) => (
          <div 
            key={mat.id} 
            draggable 
            onDragStart={(e) => handleDragStart(e, mat.id)}
            onDragEnd={handleDragEnd}
            className={`relative group bg-white/[0.03] border border-white/10 rounded-2xl transition-all ${isPending ? 'opacity-50 pointer-events-none' : 'hover:bg-white/[0.08] hover:border-indigo-500/50 cursor-grab active:cursor-grabbing'}`}
          >
            <button
              type="button"
              onClick={() => handleApri(mat.id)}
              disabled={aprendoId === mat.id}
              className="flex items-center gap-4 p-4 h-full w-full text-left disabled:opacity-50"
            >
              <div className="text-3xl transition-transform duration-300">
                {aprendoId === mat.id ? '⏳' : mat.tipo === 'link' ? '🔗' : '📄'}
              </div>
              <div className="overflow-hidden pr-10">
                <p className="text-sm font-bold text-white truncate">{mat.nome_file}</p>
                <p className="text-[10px] text-gray-500 uppercase tracking-widest">
                  {mat.tipo === 'link' ? 'Risorsa Web' : 'Documento PDF'}
                </p>
              </div>
            </button>

            {/* Menu a 3 puntini */}
            <div className="absolute top-3 right-3 z-20">
              <button 
                onClick={(e) => { e.preventDefault(); setMenuApertoId(menuApertoId === mat.id ? null : mat.id); }}
                className="w-8 h-8 rounded-full flex items-center justify-center text-white/50 hover:text-white hover:bg-white/10 transition-colors"
              >
                ⋮
              </button>
              
              {menuApertoId === mat.id && (
                <div className="absolute right-0 mt-1 w-32 bg-[#0f0f13] border border-white/10 rounded-xl shadow-xl overflow-hidden z-30">
                  <button 
                    onClick={() => handleElimina(mat.id)}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-red-400 hover:bg-red-500/10 transition-colors"
                  >
                    Elimina File
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {isDragging && (
        <div 
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="absolute bottom-4 right-4 w-32 h-32 bg-black/80 border-2 border-dashed border-red-500/50 rounded-full flex flex-col items-center justify-center animate-pulse z-50 shadow-[0_0_50px_rgba(239,68,68,0.3)] backdrop-blur-md"
        >
          <span className="text-3xl mb-1">🕳️</span>
          <span className="text-[10px] uppercase tracking-widest text-red-400 font-bold text-center leading-tight">Rilascia<br/>per<br/>Polverizzare</span>
        </div>
      )}

      {menuApertoId && (
        <div className="fixed inset-0 z-10" onClick={() => setMenuApertoId(null)} />
      )}
    </div>
  );
}