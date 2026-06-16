// types.ts
// ─── DOMAIN MODELS ────────────────────────────────────────────────────────
// Questo file contiene la "Legge" della tua app. Sia il frontend che il backend 
// devono rispettare queste interfacce.

export type NodeTypes = "sun" | "planet" | "moon";
export type WarpState = "none" | "system" | "constellation" | "multiverse";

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

export interface NodeContent {
  summary: string[];
  quiz: QuizQuestion[];
  flashcards: Flashcard[];
}

export interface NodeData {
  id: string;
  label: string;
  color: string;
  size: number;
  type: NodeTypes;
  parent?: string;
  pos?: [number, number, number]; // Opzionale perché il backend non calcola il 3D
  content?: NodeContent;          // Opzionale perché viene generato "Lazy" (su richiesta)
  isGenerated?: boolean;           // FLAG FONDAMENTALE: ci dice se l'AI ha già creato i contenuti
}

export interface SystemData {
  id: string;
  name: string;
  theme: string;
  sourceTextRef?: string;         // Riferimento a quali pagine del PDF appartiene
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