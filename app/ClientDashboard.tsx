"use client";

import { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import LearningHub from "../components/LearningHub";
import { logoutAction } from "./login/actions";
import { deleteUniverseAction } from "./universo/actions"; // Assicurati che il percorso sia corretto!

// ─── TYPES ────────────────────────────────────────────────────────────────────
export type WarpState = "none" | "system" | "constellation" | "multiverse";

export interface NodeData {
  id: string;
  label: string;
  color: string;
  size: number;
  type: "sun" | "planet" | "moon";
  parent?: string;
  pos?: [number, number, number];
  content?: {
    summary: string[];
    quiz: QuizQuestion[];
    flashcards: Flashcard[];
  };
}

export interface QuizQuestion {
  q: string;
  options: string[];
  correct: number;
  exp: string;
}

export interface Flashcard {
  front: string;
  back: string;
  level: number;
}

export interface SystemData {
  id: string;
  name: string;
  theme: string;
  graph: { nodes: NodeData[] };
}

export interface ConstellationData {
  id: string;
  name: string;
  systems: SystemData[];
}

export interface UniverseData {
  id: string;
  name: string;
  description: string;
  theme: string;
  constellations: ConstellationData[];
}

// ─── DATI SIMULATI INIZIALI ───────────────────────────────────────────────────
const INITIAL_UNIVERSES_DATA: UniverseData[] = [
  {
    id: "diritto_privato",
    name: "Diritto Privato",
    description: "Manuale Torrente · 1500 pagine",
    theme: "#6366f1",
    constellations: [
      {
        id: "cost_obbligazioni",
        name: "Libro IV — Delle Obbligazioni",
        systems: [
          {
            id: "sys_contratto",
            name: "Il Contratto in Generale",
            theme: "#e11d48",
            graph: {
              nodes: [
                { id: "sun",  label: "Il Contratto",            color: "#facc15", size: 3.5, type: "sun" },
                { id: "p1",   label: "Requisiti Essenziali",    color: "#e11d48", size: 1.8, type: "planet" },
                { id: "p2",   label: "Vizi della Volontà",      color: "#e11d48", size: 1.8, type: "planet" },
                { id: "p3",   label: "Risoluzione",             color: "#e11d48", size: 1.8, type: "planet" },
                { id: "m1_1", label: "Accordo", parent: "p1",  color: "#fda4af", size: 0.7, type: "moon" },
              ],
            },
          },
        ],
      },
    ],
  },
];

// ─── CANVAS (SSR-safe dynamic import) ─────────────────────────────────────────
const SpaceCanvas = dynamic(() => import("../components/SpaceCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 h-full bg-[#080808] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-8 h-8 border border-white/10 border-t-white/60 rounded-full animate-spin" />
        <span className="text-[10px] uppercase tracking-[0.3em] text-white/20 font-light">
          Inizializzazione universo
        </span>
      </div>
    </div>
  ),
});

// ─── SCHERMATA SELEZIONE ESAMI ─────────────────────────────────────────────────
function MultiverseScreen({
  universes,
  onSelect,
  onDelete,
}: {
  universes: UniverseData[];
  onSelect: (uni: UniverseData) => void;
  onDelete: (id: string) => void;
}) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDeleteClick = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // 🛡️ Impedisce al click di farti entrare nell'universo mentre lo cancelli
    
    const confirmed = window.confirm("ATTENZIONE: Stai per distruggere questo universo e tutti i file associati. L'azione è irreversibile. Procedere?");
    if (!confirmed) return;

    setDeletingId(id);
    await onDelete(id);
    setDeletingId(null);
  };

  return (
    <div className="w-full h-screen bg-[#080808] flex flex-col overflow-hidden relative">
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")` }}
      />

      <header className="px-12 pt-12 pb-0 flex items-end justify-between relative z-10">
        <div>
          <span className="text-[10px] uppercase tracking-[0.4em] text-white/20 font-medium block mb-3">Sistema di Studio</span>
          <h1 className="text-5xl font-thin text-white tracking-[0.15em]" style={{ fontFamily: "'Cormorant Garamond', 'Georgia', serif" }}>NEBULA</h1>
        </div>
        <div className="flex items-center gap-6">
          <span className="text-[10px] text-white/15 uppercase tracking-[0.3em]">v2.0</span>
          <form action={logoutAction}>
            <button className="text-[10px] text-red-500/50 hover:text-red-400 uppercase tracking-[0.3em] transition-colors">
              DISCONNETTI
            </button>
          </form>
        </div>
      </header>

      <div className="mx-12 mt-8 mb-12 h-px bg-white/5" />

      <main className="flex-1 px-12 pb-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 content-start relative z-10 overflow-auto">
        {universes.map((uni, i) => (
          <button
            key={uni.id}
            onClick={() => onSelect(uni)}
            disabled={deletingId === uni.id}
            className={`group text-left p-8 bg-white/[0.02] border border-white/[0.06] rounded-2xl hover:bg-white/[0.05] hover:border-white/[0.12] transition-all duration-500 relative overflow-hidden ${deletingId === uni.id ? 'opacity-50 grayscale' : ''}`}
            style={{ animationDelay: `${i * 80}ms` }}
          >
            {/* 🗑️ BOTTONE ELIMINAZIONE - ORA È SEMPRE VISIBILE AL 50% DI OPACITÀ, E AL 100% SE CI PASSI SOPRA */}
            <div className="absolute top-4 right-4 z-20 opacity-50 hover:opacity-100 transition-opacity duration-300">
              <div 
                onClick={(e) => handleDeleteClick(e, uni.id)}
                className="text-red-500 hover:bg-red-500/20 p-2 rounded-full backdrop-blur-md transition-all cursor-pointer"
                title="Distruggi Universo"
              >
                {deletingId === uni.id ? (
                  <span className="w-5 h-5 block border-2 border-red-500 border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                )}
              </div>
            </div>

            <div className="absolute top-0 left-0 right-0 h-px opacity-60" style={{ background: uni.theme }} />
            <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none rounded-2xl" style={{ background: `radial-gradient(ellipse at top left, ${uni.theme}08, transparent 70%)` }} />
            <div className="w-2 h-2 rounded-full mb-8 opacity-80" style={{ backgroundColor: uni.theme, boxShadow: `0 0 12px ${uni.theme}60` }} />
            
            <h3 className="text-xl font-light text-white mb-2 tracking-wide" style={{ fontFamily: "'Cormorant Garamond', 'Georgia', serif" }}>{uni.name}</h3>
            <p className="text-white/30 text-xs font-light tracking-wide">{uni.description}</p>

            <div className="mt-8 flex items-center gap-2 text-white/20 group-hover:text-white/40 transition-colors">
              <span className="text-[10px] uppercase tracking-[0.3em]">
                {deletingId === uni.id ? "Distruzione in corso..." : "Esplora"}
              </span>
              <span className="text-xs">→</span>
            </div>
          </button>
        ))}

        <button className="group text-left p-8 bg-transparent border border-dashed border-white/[0.06] rounded-2xl hover:border-white/[0.15] transition-all duration-500 flex flex-col items-center justify-center gap-3">
          <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-white/20 group-hover:text-white/50 group-hover:border-white/30 transition-all text-lg">+</div>
          <span className="text-[10px] uppercase tracking-[0.3em] text-white/20 group-hover:text-white/40 transition-colors">Carica Materiale</span>
        </button>
      </main>
    </div>
  );
}

// ─── APP ROOT ───────────────────────────────────────────────────────
export default function ClientDashboard() {
  const [mounted, setMounted] = useState(false);
  const [universesList, setUniversesList] = useState<UniverseData[]>(INITIAL_UNIVERSES_DATA);
  
  const [view, setView] = useState<"multiverse" | "universe">("multiverse");
  const [currentExam, setCurrentExam] = useState<UniverseData | null>(null);
  const [activeConstellation, setActiveConstellation] = useState<ConstellationData | null>(null);
  const [activeSystem, setActiveSystem] = useState<SystemData | null>(null);
  const [expandedCost, setExpandedCost] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<NodeData | null>(null);
  const [warpState, setWarpState] = useState<WarpState>("none");
  const [warpColor, setWarpColor] = useState("#ffffff");

  useEffect(() => { setMounted(true); }, []);

  const isWarping = warpState !== "none";

  // 🚀 GESTIONE ELIMINAZIONE REALE
  const handleUniverseDelete = async (idToDestroy: string) => {
    try {
      const res = await deleteUniverseAction(idToDestroy);
      if (res?.error) {
        alert("Errore sistemi di puntamento: " + res.error);
      } else {
        setUniversesList(prev => prev.filter(u => u.id !== idToDestroy));
      }
    } catch (error) {
      console.error("Errore critico durante l'eliminazione:", error);
      alert("Errore di connessione. Riprova.");
    }
  };

  const handleUniverseSelect = (uni: UniverseData) => {
    setCurrentExam(uni);
    setActiveConstellation(uni.constellations[0]);
    setActiveSystem(uni.constellations[0].systems[0]);
    setExpandedCost(uni.constellations[0].id);
    setView("universe");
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

  const handleReturnToMultiverse = () => {
    setWarpState("multiverse");
    setWarpColor(currentExam?.theme || "#ffffff");
    setSelectedTopic(null);
    setTimeout(() => {
      setWarpState("none");
      setView("multiverse");
      setCurrentExam(null);
      setActiveConstellation(null);
      setActiveSystem(null);
    }, 1100);
  };

  const rawNodesJSON = useMemo(
    () => JSON.stringify(
      activeSystem?.graph.nodes.map(({ id, label, color, size, type, parent }) => ({ id, label, color, size, type, parent })) || []
    ),
    [activeSystem]
  );

  const structuredGraph = useMemo(() => {
    if (!activeSystem) return { nodes: [], edges: [] };
    const rawNodes = activeSystem.graph.nodes;
    const sunNode: NodeData = { ...rawNodes.find((n) => n.type === "sun")!, pos: [0, 0, 0] };
    const planets = rawNodes.filter((n) => n.type === "planet");
    const moons = rawNodes.filter((n) => n.type === "moon");

    const processedNodes: NodeData[] = [sunNode];
    const edges: { source: [number,number,number]; target: [number,number,number]; color: string }[] = [];

    planets.forEach((p, i) => {
      const angle = (i / planets.length) * Math.PI * 2;
      const dist = 16;
      const pos: [number, number, number] = [ Math.cos(angle) * dist, (i % 2 === 0 ? 1 : -1) * 1.5, Math.sin(angle) * dist ];
      processedNodes.push({ ...p, pos });
      edges.push({ source: sunNode.pos!, target: pos, color: activeSystem.theme });
    });

    moons.forEach((m) => {
      const parent = processedNodes.find((n) => n.id === m.parent);
      if (parent?.pos) {
        const siblingMoons = moons.filter((sm) => sm.parent === m.parent);
        const mIndex = siblingMoons.indexOf(m);
        const angle = (mIndex / siblingMoons.length) * Math.PI * 2;
        const pos: [number, number, number] = [ parent.pos[0] + Math.cos(angle) * 5, parent.pos[1] + Math.sin(angle * 2) * 1.5, parent.pos[2] + Math.sin(angle) * 5 ];
        processedNodes.push({ ...m, pos });
        edges.push({ source: parent.pos!, target: pos, color: activeSystem.theme });
      }
    });

    return { nodes: processedNodes, edges };
  }, [activeSystem]);

  if (!mounted) return <div className="w-full h-screen bg-[#080808]" />;
  if (view === "multiverse" || !currentExam || !activeSystem) {
    return <MultiverseScreen universes={universesList} onSelect={handleUniverseSelect} onDelete={handleUniverseDelete} />;
  }

  return (
    <main className="w-full h-screen bg-[#080808] relative overflow-hidden flex">
      <aside className="w-[280px] h-full flex flex-col z-40 shrink-0 relative border-r border-white/[0.05]">
        <div className="absolute inset-0 bg-[#080808]/90 backdrop-blur-2xl" />
        <div className="relative z-10 flex flex-col h-full p-7">
          <div className="mb-8">
            <h1 className="text-2xl font-thin text-white tracking-[0.3em]" style={{ fontFamily: "'Cormorant Garamond', 'Georgia', serif" }}>NEBULA</h1>
          </div>
          <div className="mb-6 pb-6 border-b border-white/[0.05]">
            <span className="text-[9px] uppercase tracking-[0.3em] text-white/20 block mb-1.5">Esame</span>
            <h2 className="text-sm font-medium text-white/80 leading-snug">{currentExam.name}</h2>
          </div>
          <nav className="flex-1 overflow-y-auto space-y-1 pr-1" style={{ scrollbarWidth: "none" }}>
            {currentExam.constellations.map((cost) => (
              <div key={cost.id}>
                <button onClick={() => setExpandedCost(expandedCost === cost.id ? null : cost.id)} className="w-full text-left py-2.5 px-1 flex items-center justify-between group">
                  <span className={`text-[11px] font-medium transition-colors leading-tight ${expandedCost === cost.id ? "text-white/70" : "text-white/25 group-hover:text-white/45"}`}>{cost.name}</span>
                  <span className={`text-white/20 text-[10px] transition-transform duration-200 ${expandedCost === cost.id ? "rotate-90" : ""}`}>›</span>
                </button>
                {expandedCost === cost.id && (
                  <div className="ml-2 pl-3 border-l border-white/[0.07] space-y-0.5 mb-2">
                    {cost.systems.map((sys) => (
                      <button key={sys.id} onClick={() => handleSystemChange(cost, sys)} className={`w-full text-left py-2 px-2 rounded-lg transition-all duration-200 flex items-center gap-2.5 ${activeSystem.id === sys.id ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"}`}>
                        <div className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: sys.theme, boxShadow: activeSystem.id === sys.id ? `0 0 6px ${sys.theme}` : "none" }} />
                        <span className={`text-[10px] leading-snug ${activeSystem.id === sys.id ? "text-white/80" : "text-white/30"}`}>{sys.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </nav>
          <div className="pt-6 border-t border-white/[0.05]">
            <button onClick={handleReturnToMultiverse} className="w-full py-2.5 text-[9px] uppercase tracking-[0.3em] text-white/20 hover:text-white/50 transition-colors text-center">
              ← Tutti gli esami
            </button>
          </div>
        </div>
      </aside>

      <div className="flex-1 h-full relative">
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(8,8,8,0.85)_100%)] z-10" />
        <div className="absolute top-8 left-8 z-20 pointer-events-none">
          <span className="text-[9px] uppercase tracking-[0.35em] text-white/20 block mb-1">Sistema attivo</span>
          <h2 className="text-lg font-light text-white/60 tracking-wide" style={{ fontFamily: "'Cormorant Garamond', 'Georgia', serif" }}>{activeSystem.name}</h2>
        </div>
        {!selectedTopic && (
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
            <span className="text-[9px] uppercase tracking-[0.35em] text-white/15">Clicca su un nodo per studiare</span>
          </div>
        )}
        <SpaceCanvas
          rawNodesJSON={rawNodesJSON}
          systemTheme={activeSystem.theme}
          isWarping={isWarping}
          warpState={warpState}
          warpColor={warpColor}
          onSelectId={(id) => {
            const node = structuredGraph.nodes.find((n) => n.id === id) ?? null;
            setSelectedTopic(node);
          }}
        />
      </div>

      {selectedTopic && (
        <LearningHub topic={selectedTopic} systemName={activeSystem.name} onClose={() => setSelectedTopic(null)} />
      )}
    </main>
  );
}