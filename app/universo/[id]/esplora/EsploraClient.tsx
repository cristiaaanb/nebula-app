"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import LearningHub from "@/components/LearningHub";
import BigBangButton from "@/components/BigBangButton";
import UtilizzoIndicator from "@/components/UtilizzoIndicator";
import { ConstellationData, SystemData, NodeData, WarpState } from "@/app/types";

// 🛡️ LO SCUDO ANTI-CRASH: Se il 3D muore, l'app sopravvive
class CanvasErrorBoundary extends React.Component<{children: React.ReactNode}, { hasError: boolean, error: Error | null }> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-[#080808] text-white p-8 text-center z-50">
          <span className="text-4xl mb-4">⚠️</span>
          <h3 className="text-xl font-light mb-2">Interferenza Spaziale</h3>
          <p className="text-xs text-white/50 bg-white/5 p-4 rounded max-w-lg mb-6 border border-red-500/20">
            {this.state.error?.message || "Il motore grafico (WebGL) ha perso il contesto."}
          </p>
          <button onClick={() => window.location.reload()} className="px-6 py-2 text-xs uppercase tracking-widest border border-white/20 rounded hover:bg-white/10 transition-colors">
            Riavvia Sensori
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const SpaceCanvas = dynamic(() => import("@/components/SpaceCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 h-full bg-[#080808] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border border-white/10 border-t-white/60 rounded-full animate-spin" />
      </div>
    </div>
  ),
});

interface EsploraClientProps {
  initialUniverseData: any; 
}

export default function EsploraClient({ initialUniverseData }: EsploraClientProps) {
  const router = useRouter();

  // 1. 🚀 ACCENSIONE RITARDATA: Diamo a Next.js il tempo di finire l'Hydration
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => {
    // 150ms di ritardo annientano la "gara di velocità" che fa crashare WebGL
    const timer = setTimeout(() => setIsMounted(true), 150);
    return () => clearTimeout(timer);
  }, []);

  // 🛡️ Derivazioni sicure anche quando initialUniverseData manca: tutti gli hook
  // di questo componente devono restare incondizionati (Rules of Hooks), quindi
  // il return anticipato per dati mancanti va DOPO tutte le dichiarazioni di hook
  let mappaGenerata = initialUniverseData?.mappa_json;
  if (typeof mappaGenerata === 'string') {
    try { mappaGenerata = JSON.parse(mappaGenerata); }
    catch (e) { mappaGenerata = []; }
  }

  const isMapEmpty = !mappaGenerata || !Array.isArray(mappaGenerata) || mappaGenerata.length === 0;
  const constellationsData = isMapEmpty ? [] : mappaGenerata; 
  const defaultCost = isMapEmpty ? null : constellationsData[0];
  const defaultSys = defaultCost && defaultCost.systems ? defaultCost.systems[0] : null;

  const [currentExam] = useState<any>(initialUniverseData);
  const [activeConstellation, setActiveConstellation] = useState<ConstellationData | null>(defaultCost);
  const [activeSystem, setActiveSystem] = useState<SystemData | null>(defaultSys);
  const [expandedCost, setExpandedCost] = useState<string | null>(defaultCost?.id || null);
  
  const [selectedTopic, setSelectedTopic] = useState<NodeData | null>(null);
  const [warpState, setWarpState] = useState<WarpState>("none");
  const [warpColor, setWarpColor] = useState(defaultSys?.theme || "#ffffff");

  const isWarping = warpState !== "none";

  // 🛡️ Il Big Bang (BigBangButton) può popolare mappa_json DOPO il primo mount,
  // quando activeSystem/activeConstellation erano stati inizializzati a null
  // (mappa ancora vuota). useState ignora il nuovo valore di default sui render
  // successivi, quindi senza questo effetto lo schermo resterebbe nero finché
  // non si ricarica la pagina a mano.
  useEffect(() => {
    if (!activeSystem && !isMapEmpty && defaultSys) {
      setActiveConstellation(defaultCost);
      setActiveSystem(defaultSys);
      setExpandedCost(defaultCost?.id || null);
      setWarpColor(defaultSys.theme || "#ffffff");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMapEmpty, defaultSys, defaultCost, activeSystem]);

  const rawNodesJSON = useMemo(() => {
    if (!activeSystem || !activeSystem.graph || !activeSystem.graph.nodes) return "[]";
    return JSON.stringify(
      activeSystem.graph.nodes.map(({ id, label, color, size, type, parent, isGenerated }: any) => ({
        id, label, color, size, type, parent, isGenerated
      }))
    );
  }, [activeSystem]);

  // 🛡️ Aggiornamento immutabile: la fonte di verità resta activeSystem/mappa_json,
  // niente mutazioni dirette sull'oggetto node (vedi LearningHub)
  const handleNodeUpdate = (nodeId: string, updates: Partial<NodeData>) => {
    setActiveSystem(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        graph: {
          ...prev.graph,
          nodes: prev.graph.nodes.map(n => (n.id === nodeId ? { ...n, ...updates } : n)),
        },
      };
    });
    setSelectedTopic(prev => (prev && prev.id === nodeId ? { ...prev, ...updates } : prev));
  };

  const handleSystemChange = (cost: ConstellationData, sys: SystemData) => {
    if (!activeSystem || sys.id === activeSystem.id) return;
    const isNewConstellation = activeConstellation && cost.id !== activeConstellation.id;
    
    setWarpState(isNewConstellation ? "constellation" : "system");
    setWarpColor(sys.theme);
    setSelectedTopic(null);
    
    setTimeout(() => {
      setActiveConstellation(cost);
      setActiveSystem(sys);
      setWarpState("none");
    }, 1100);
  };

  // Controllo di Sicurezza Assoluto: Se mancano i dati dal server (dopo tutti gli hook)
  if (!initialUniverseData) {
    return (
      <div className="w-screen h-screen bg-[#080808] flex items-center justify-center flex-col gap-4">
        <p className="text-white/50 text-xs uppercase tracking-[0.2em]">Errore di connessione agli archivi.</p>
        <button onClick={() => router.push('/')} className="text-white border border-white/20 px-4 py-2 rounded text-xs">Torna alla Dashboard</button>
      </div>
    );
  }

  if (isMapEmpty) {
    return (
      <div className="w-full h-screen flex flex-col items-center justify-center bg-[#080808] text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[url('/textures/nebula.jpg')] opacity-20 bg-cover bg-center" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#080808] opacity-90" />
        
        <div className="relative z-10 flex flex-col items-center max-w-lg text-center p-8 bg-white/[0.02] border border-white/10 rounded-3xl backdrop-blur-md shadow-2xl">
          <div className="w-16 h-16 bg-indigo-500/20 border border-indigo-500/30 rounded-full flex items-center justify-center mb-6">
            <span className="text-3xl animate-pulse">🔭</span>
          </div>
          <h1 className="text-3xl font-bold mb-4 tracking-wider text-white">Spazio Inesplorato</h1>
          <p className="text-gray-400 mb-8 text-sm leading-relaxed">
            I materiali di <span className="text-white font-semibold">{initialUniverseData.nome || initialUniverseData.name}</span> sono nei nostri archivi, ma lo spazio 3D non è ancora stato calcolato.
          </p>
          <BigBangButton
            universoId={initialUniverseData.id}
            initialStato={initialUniverseData.stato_generazione}
            initialErrore={initialUniverseData.errore_generazione}
          />
          <div className="mt-4">
            <UtilizzoIndicator />
          </div>
          <button onClick={() => router.push('/')} className="mt-8 text-xs text-white/30 hover:text-white/80 transition-colors uppercase tracking-widest">
            ← Torna alla Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!activeSystem) return <div className="w-screen h-screen bg-[#080808]" />;

  return (
    <main className="w-screen h-screen bg-[#080808] relative overflow-hidden flex">
      <aside className="w-[280px] h-full flex flex-col z-40 shrink-0 relative border-r border-white/[0.05]">
        <div className="absolute inset-0 bg-[#080808]/90 backdrop-blur-2xl" />

        <div className="relative z-10 flex flex-col h-full p-7">
          <div className="mb-8 flex justify-between items-center">
            <h1 className="text-2xl font-bold text-white tracking-[0.2em] drop-shadow-md">NEBULA</h1>
            <button onClick={() => router.push('/')} className="text-[10px] text-white/30 hover:text-white/80 uppercase tracking-widest transition-colors">Esci ✕</button>
          </div>

          <div className="mb-6 pb-6 border-b border-white/[0.05]">
            <span className="text-[9px] uppercase tracking-[0.3em] text-white/20 block mb-1.5">Universo</span>
            <h2 className="text-sm font-medium text-white/80 leading-snug mb-2">{currentExam.nome || currentExam.name}</h2>
            <UtilizzoIndicator />
          </div>

          <nav className="flex-1 overflow-y-auto space-y-1 pr-1" style={{ scrollbarWidth: "none" }}>
            {constellationsData.map((cost: any) => (
              <div key={cost.id}>
                <button
                  onClick={() => setExpandedCost(expandedCost === cost.id ? null : cost.id)}
                  className="w-full text-left py-2.5 px-1 flex items-center justify-between group"
                >
                  <span className={`text-[11px] font-medium transition-colors leading-tight ${expandedCost === cost.id ? "text-white/70" : "text-white/25 group-hover:text-white/45"}`}>{cost.name}</span>
                  <span className={`text-white/20 text-[10px] transition-transform duration-200 ${expandedCost === cost.id ? "rotate-90" : ""}`}>›</span>
                </button>

                {expandedCost === cost.id && (
                  <div className="ml-2 pl-3 border-l border-white/[0.07] space-y-0.5 mb-2">
                    {cost.systems.map((sys: any) => (
                      <button
                        key={sys.id}
                        onClick={() => handleSystemChange(cost, sys)}
                        className={`w-full text-left py-2 px-2 rounded-lg transition-all duration-200 flex items-center gap-2.5 ${activeSystem.id === sys.id ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"}`}
                      >
                        <div className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: sys.theme, boxShadow: activeSystem.id === sys.id ? `0 0 6px ${sys.theme}` : "none" }} />
                        <span className={`text-[10px] leading-snug ${activeSystem.id === sys.id ? "text-white/80" : "text-white/30"}`}>{sys.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>
      </aside>

      <div className="flex-1 h-full relative">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(8,8,8,0.85)_100%)] z-10" />

        <div className="absolute top-8 left-8 z-20 pointer-events-none">
          <span className="text-[9px] uppercase tracking-[0.35em] text-white/20 block mb-1">Sistema attivo</span>
          <h2 className="text-2xl font-light text-white/80 tracking-wide drop-shadow-lg">{activeSystem.name}</h2>
        </div>

        {/* 🚀 IL MARTELLO CON LO SCUDO: Il 3D è protetto da crash catastrofici */}
        {isMounted ? (
          <CanvasErrorBoundary>
            <SpaceCanvas
              rawNodesJSON={rawNodesJSON}
              systemTheme={activeSystem.theme}
              systemId={activeSystem.id}
              isWarping={isWarping}
              warpState={warpState}
              warpColor={warpColor}
              selectedId={selectedTopic?.id ?? null}
              onSelectId={(id) => {
                const node = activeSystem.graph.nodes.find((n: any) => n.id === id) ?? null;
                setSelectedTopic(node);
              }}
            />
          </CanvasErrorBoundary>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#080808]">
            <div className="w-8 h-8 border border-white/10 border-t-white/60 rounded-full animate-spin" />
          </div>
        )}
      </div>

      {selectedTopic && (
        <LearningHub
          topic={selectedTopic}
          systemName={activeSystem.name}
          universoId={initialUniverseData.id}
          onClose={() => setSelectedTopic(null)}
          onNodeUpdate={handleNodeUpdate}
        />
      )}
    </main>
  );
}