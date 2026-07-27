"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import { Canvas, useFrame, useThree, ThreeEvent } from "@react-three/fiber";
import { OrbitControls, Html, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { NodeData } from "@/app/types"; 

interface NodeWithPos extends NodeData {
  pos: [number, number, number];
}

interface SpaceCanvasProps {
  rawNodesJSON: string;
  systemTheme: string;
  systemId?: string;
  isWarping: boolean;
  warpState: string;
  warpColor: string;
  selectedId?: string | null;
  onSelectId: (id: string) => void;
}

// 🛡️ Decluttering label 3D: sotto questa distanza dalla camera l'etichetta
// breve compare anche senza hover (LOD); sopra, solo su hover/selezione.
const NEAR_LABEL_DISTANCE = 14;
// Se un pianeta ha più lune di questa soglia, le raggruppa in un badge "×N"
// finché la camera non si avvicina abbastanza o l'utente ci clicca sopra.
const CLUSTER_MIN_MOONS = 6;
const CLUSTER_EXPAND_DISTANCE = 10;

// ─── COMPONENTE 1: SFONDO FOTOGRAFICO REALE (fisso per tutti gli universi) ──
function DynamicBackground() {
  const texture = useTexture("/textures/nebula.jpg");
  const bgRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (bgRef.current) {
      // Rotazione e fluttuazione lentissima in lontananza per non dare l'idea di un pannello statico
      bgRef.current.rotation.y = state.clock.getElapsedTime() * 0.002;
      bgRef.current.rotation.z = Math.sin(state.clock.getElapsedTime() * 0.04) * 0.03;
    }
  });

  return (
    <mesh ref={bgRef} position={[0, 0, 0]}>
      {/* Sfera gigante che avvolge l'intera scena sullo sfondo */}
      <sphereGeometry args={[75, 32, 32]} />
      <meshBasicMaterial
        map={texture}
        side={THREE.BackSide}             // Renderizza la foto sulla parete INTERNA della sfera
        transparent={true}
        opacity={0.35}                    // Soffusa per non distrarre dai nodi in primo piano
        blending={THREE.AdditiveBlending} // 🚀 IL SEGRETO: Elimina il nero e fonde la foto con le stelle
        depthWrite={false}                // Impedisce glitch grafici sovrapponendosi a linee o pianeti
      />
    </mesh>
  );
}

// ─── COMPONENTE 2: GALASSIA PROCEDURALE A PARTICELLE ─────────────────
function ProceduralGalaxy({ themeColor }: { themeColor: string }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, colors, count } = useMemo(() => {
    const count = 15000; // Densità elevata per creare l'effetto pulviscolo
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const branches = 3;             // 3 bracci a spirale
    const radius = 35;              // Raggio bilanciato per integrarsi con i pianeti
    const spin = 1.8;                                   

    const colorInside = new THREE.Color("#ffffff");      
    const colorOutside = new THREE.Color(themeColor);   

    for (let i = 0; i < count; i++) {
      const r = Math.random() * radius;
      
      const branchAngle = ((i % branches) / branches) * Math.PI * 2;
      const spinAngle = r * spin;

      // Spessore e dispersione tridimensionale morbida (effetto nuvola cosmica)
      const randomX = (Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.3 * r);
      const randomY = (Math.pow(Math.random(), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.15 * r);
      const randomZ = (Math.pow(Math.pow(Math.random(), 3), 3) * (Math.random() < 0.5 ? 1 : -1) * 0.3 * r);

      const i3 = i * 3;
      positions[i3]     = Math.cos(branchAngle + spinAngle) * r + randomX;
      positions[i3 + 1] = randomY; 
      positions[i3 + 2] = Math.sin(branchAngle + spinAngle) * r + randomZ;

      // Sfumatura dal centro della galassia (bianco) verso l'esterno (colore del tema)
      const mixedColor = colorInside.clone();
      mixedColor.lerp(colorOutside, r / radius);

      colors[i3]     = mixedColor.r;
      colors[i3 + 1] = mixedColor.g;
      colors[i3 + 2] = mixedColor.b;
    }

    return { positions, colors, count };
  }, [themeColor]);

  useFrame((state) => {
    if (pointsRef.current) {
      // Rotazione della galassia a punti (leggermente più veloce della foto per creare parallasse)
      pointsRef.current.rotation.y = state.clock.getElapsedTime() * 0.012;
    }
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.22}
        sizeAttenuation={true}
        depthWrite={false}
        vertexColors={true}
        transparent
        opacity={0.4}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

// ─── COMPONENTE 3: SINGOLO NODO INTERATTIVO (SOLE / PIANETI / LUNE) ──
function SpaceNode({ node, onSelect, isSelected = false }: { node: NodeWithPos; onSelect: (id: string) => void; isSelected?: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const [nearCamera, setNearCamera] = useState(false);
  const wasNear = useRef(false);
  const worldPos = useMemo(() => new THREE.Vector3(...node.pos), [node.pos]);

  useFrame(({ camera }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += node.type === "sun" ? 0.002 : 0.01;
    }
    // LOD: mostra l'etichetta senza hover solo quando la camera è abbastanza vicina
    const isNear = camera.position.distanceTo(worldPos) < NEAR_LABEL_DISTANCE;
    if (isNear !== wasNear.current) {
      wasNear.current = isNear;
      setNearCamera(isNear);
    }
  });

  const showLabel = hovered || isSelected || nearCamera;

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation(); 
    onSelect(node.id);
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = "pointer";
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = "default";
  };

  return (
    <group position={node.pos}>
      <mesh ref={meshRef} onClick={handleClick} onPointerOver={handlePointerOver} onPointerOut={handlePointerOut}>
        <sphereGeometry args={[node.size, 32, 32]} />
        <meshStandardMaterial
          // Se il pianeta è studiato (isGenerated) diventa verde (#22c55e), altrimenti colore normale
          color={hovered && node.type !== 'sun' ? "#ffffff" : node.isGenerated ? "#22c55e" : node.color}
          // Aggiungiamo un bagliore (emissive) se è stato studiato
          emissive={node.type === "sun" ? node.color : node.isGenerated ? "#22c55e" : hovered ? node.color : "#000000"}
          emissiveIntensity={node.type === "sun" ? 2.0 : node.isGenerated ? 0.6 : hovered ? 0.6 : 0}
          roughness={0.3}
          metalness={0.8}
        />

        
      </mesh>

      {showLabel && (
        <Html distanceFactor={15} center position={[0, -node.size - 0.8, 0]} style={{ pointerEvents: 'none' }}>
          <div className="flex flex-col items-center justify-center transition-all duration-300">
            <div className="text-white text-[11px] uppercase tracking-[0.2em] whitespace-nowrap bg-black/60 px-3 py-1.5 rounded-md backdrop-blur-md border border-white/10 shadow-xl">
              {node.label}
            </div>
            {hovered && <div className="mt-2 w-1 h-1 rounded-full bg-white animate-ping" />}
          </div>
        </Html>
      )}
    </group>
  );
}

// ─── COMPONENTE 3B: CLUSTER DI LUNE RAVVICINATE ──────────────────────
// Sotto CLUSTER_MIN_MOONS lune per pianeta, le mostra sempre singole.
// Sopra, le raggruppa in un badge "×N" finché la camera non si avvicina
// (CLUSTER_EXPAND_DISTANCE) o l'utente non ci clicca sopra.
function MoonCluster({ moons, onSelect, selectedId }: { moons: NodeWithPos[]; onSelect: (id: string) => void; selectedId?: string | null }) {
  const centroid = useMemo<[number, number, number]>(() => {
    const sum = moons.reduce((acc, m) => [acc[0] + m.pos[0], acc[1] + m.pos[1], acc[2] + m.pos[2]], [0, 0, 0]);
    return [sum[0] / moons.length, sum[1] / moons.length, sum[2] / moons.length];
  }, [moons]);

  const worldPos = useMemo(() => new THREE.Vector3(...centroid), [centroid]);
  const [forcedOpen, setForcedOpen] = useState(false);
  const [nearCamera, setNearCamera] = useState(false);
  const wasNear = useRef(false);

  useFrame(({ camera }) => {
    const isNear = camera.position.distanceTo(worldPos) < CLUSTER_EXPAND_DISTANCE;
    if (isNear !== wasNear.current) {
      wasNear.current = isNear;
      setNearCamera(isNear);
    }
  });

  // Se la selezione corrente appartiene a questo cluster, tienilo aperto
  const containsSelected = !!selectedId && moons.some(m => m.id === selectedId);

  if (forcedOpen || nearCamera || containsSelected) {
    return (
      <>
        {moons.map(m => (
          <SpaceNode key={m.id} node={m} onSelect={onSelect} isSelected={m.id === selectedId} />
        ))}
      </>
    );
  }

  return (
    <group position={centroid}>
      <mesh
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); setForcedOpen(true); }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); document.body.style.cursor = "pointer"; }}
        onPointerOut={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); document.body.style.cursor = "default"; }}
      >
        <sphereGeometry args={[0.6, 16, 16]} />
        <meshStandardMaterial color="#9ca3af" emissive="#4b5563" emissiveIntensity={0.4} roughness={0.4} metalness={0.6} />
      </mesh>
      <Html distanceFactor={15} center position={[0, 1, 0]} style={{ pointerEvents: 'none' }}>
        <div className="text-white text-[11px] font-bold bg-black/70 px-2.5 py-1 rounded-full border border-white/10 backdrop-blur-md whitespace-nowrap">
          ×{moons.length}
        </div>
      </Html>
    </group>
  );
}

// ─── COMPONENTE 4: SCENA INTERNA THREE.JS ─────────────────────────────
// Framing di default della camera (stesso valore del prop iniziale del Canvas):
// il sole è sempre ricentrato in [0,0,0] per qualunque sistema, quindi questa è
// la posizione/target "canonica" verso cui rientrare ad ogni cambio sistema.
const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 15, 30);
const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0, 0, 0);
const CAMERA_TRANSITION_MS = 500; // dentro il range 400-600ms richiesto

function easeInOutQuad(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

// ─── COMPONENTE: RIENTRO FLUIDO DELLA CAMERA AD OGNI CAMBIO SISTEMA ──
// Nessun nuovo shader/particellare: solo un lerp di camera.position e
// controls.target verso il framing di default, con easing in-out.
function CameraRig({ systemId, controlsRef }: { systemId: string; controlsRef: React.RefObject<any> }) {
  const { camera } = useThree();
  const animRef = useRef<{ fromPos: THREE.Vector3; fromTarget: THREE.Vector3; start: number } | null>(null);

  useEffect(() => {
    const controls = controlsRef.current;
    animRef.current = {
      fromPos: camera.position.clone(),
      fromTarget: controls ? controls.target.clone() : DEFAULT_CAMERA_TARGET.clone(),
      start: performance.now(),
    };
    if (controls) controls.autoRotate = false;
    // Si attiva solo al vero cambio di sistema (systemId), non ad ogni
    // rigenerazione di contenuto (che cambierebbe rawNodesJSON ma non il sistema)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [systemId]);

  useFrame(() => {
    const anim = animRef.current;
    if (!anim) return;

    const t = Math.min((performance.now() - anim.start) / CAMERA_TRANSITION_MS, 1);
    const eased = easeInOutQuad(t);

    camera.position.lerpVectors(anim.fromPos, DEFAULT_CAMERA_POS, eased);

    const controls = controlsRef.current;
    if (controls) {
      controls.target.lerpVectors(anim.fromTarget, DEFAULT_CAMERA_TARGET, eased);
      controls.update();
    }

    if (t >= 1) {
      animRef.current = null;
      if (controls) controls.autoRotate = true;
    }
  });

  return null;
}

function Scene({ rawNodesJSON, onSelectId, systemTheme, systemId, warpState, selectedId }: { rawNodesJSON: string, onSelectId: (id: string) => void, systemTheme: string, systemId: string, warpState: string, selectedId?: string | null }) {
  const controlsRef = useRef<any>(null);
  const nodes = useMemo(() => {
    try {
      const parsed: NodeData[] = JSON.parse(rawNodesJSON);
      const sun = parsed.find(n => n.type === "sun");
      if (!sun) return [];

      const sunNode: NodeWithPos = { ...sun, pos: [0, 0, 0] };
      const planets = parsed.filter(n => n.type === "planet");
      const moons = parsed.filter(n => n.type === "moon");

      const processed: NodeWithPos[] = [sunNode];

      planets.forEach((p, i) => {
        const angle = (i / planets.length) * Math.PI * 2;
        const dist = 12 + (i * 2); 
        const pos: [number, number, number] = [
          Math.cos(angle) * dist,
          Math.sin(angle * 2) * 2, 
          Math.sin(angle) * dist,
        ];
        processed.push({ ...p, pos });
      });

      moons.forEach((m) => {
        const parent = processed.find(n => n.id === m.parent);
        if (parent) {
          const siblingMoons = moons.filter(sm => sm.parent === m.parent);
          const mIndex = siblingMoons.indexOf(m);
          const angle = (mIndex / siblingMoons.length) * Math.PI * 2;
          const pos: [number, number, number] = [
            parent.pos[0] + Math.cos(angle) * 3,
            parent.pos[1] + Math.sin(angle * 4) * 0.5,
            parent.pos[2] + Math.sin(angle) * 3,
          ];
          processed.push({ ...m, pos });
        }
      });

      return processed;
    } catch (err) {
      console.error("Errore parsing nodi:", err);
      return [];
    }
  }, [rawNodesJSON]);

  const orbitsDists = useMemo(() => {
    return nodes
      .filter(n => n.type === "planet")
      .map(n => Math.sqrt(n.pos[0] ** 2 + n.pos[2] ** 2));
  }, [nodes]);

  // Raggruppa le lune per pianeta genitore, per decidere se mostrarle
  // singole o come cluster "×N" (vedi MoonCluster)
  const moonGroups = useMemo(() => {
    const groups = new Map<string, NodeWithPos[]>();
    nodes.filter(n => n.type === "moon").forEach(m => {
      const key = m.parent || "orphan";
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(m);
    });
    return groups;
  }, [nodes]);

  return (
    <>
      {/* Luci ambientali ed enfasi sul punto centrale */}
      <ambientLight intensity={0.2} />
      <pointLight position={[0, 0, 0]} intensity={300} color={systemTheme} distance={100} decay={1.5} />
      <directionalLight position={[10, 20, 10]} intensity={0.5} />

      {/* 🚀 LAYER SFONDO 1: Texture fotografica reale filtrata */}
      <DynamicBackground />

      {/* 🚀 LAYER SFONDO 2: Nuvola cosmica a particelle matematiche */}
      <ProceduralGalaxy themeColor={systemTheme} />

      {/* Raggi neon della costellazione */}
      <group>
        {nodes.map(node => {
          if (node.type === "sun") return null;
          
          let startPos: [number, number, number] = [0, 0, 0];
          if (node.type === "moon") {
            const parent = nodes.find(n => n.id === node.parent);
            if (parent) startPos = parent.pos;
          }

          const points = [
            new THREE.Vector3(...startPos),
            new THREE.Vector3(...node.pos)
          ];
          const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);

          return (
            <line key={`link-${node.id}`}>
              <primitive object={lineGeometry} attach="geometry" />
              <lineBasicMaterial 
                color={systemTheme} 
                transparent 
                opacity={0.25} 
                blending={THREE.AdditiveBlending} 
              />
            </line>
          );
        })}
      </group>

      {/* Anelli piatti delle orbite */}
      <group rotation={[Math.PI / 2, 0, 0]}>
        {orbitsDists.map((dist, i) => {
          const orbitGeometry = new THREE.RingGeometry(dist - 0.03, dist + 0.03, 64);
          return (
            <mesh key={`orbit-${i}`}>
              <primitive object={orbitGeometry} attach="geometry" />
              <meshBasicMaterial 
                color={systemTheme} 
                transparent 
                opacity={0.08} 
                side={THREE.DoubleSide} 
              />
            </mesh>
          );
        })}
      </group>

      {/* Render dei corpi celesti: sole/pianeti sempre singoli, lune raggruppate se numerose */}
      <group>
        {nodes.filter(n => n.type !== "moon").map(node => (
          <SpaceNode key={node.id} node={node} onSelect={onSelectId} isSelected={node.id === selectedId} />
        ))}
        {Array.from(moonGroups.entries()).map(([parentId, moons]) =>
          moons.length > CLUSTER_MIN_MOONS ? (
            <MoonCluster key={`cluster-${parentId}`} moons={moons} onSelect={onSelectId} selectedId={selectedId} />
          ) : (
            moons.map(m => (
              <SpaceNode key={m.id} node={m} onSelect={onSelectId} isSelected={m.id === selectedId} />
            ))
          )
        )}
      </group>

      {/* Controlli fluidi con scivolamento e frizione temporizzata */}
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={true}
        minDistance={8}
        maxDistance={50}
        // 🛡️ Evita di guardare mai i poli della sfera di sfondo (dove una foto
        // non panoramica si stira/pinza in modo evidente)
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI - Math.PI / 6}
        autoRotate={true}
        autoRotateSpeed={0.15}
        enableDamping={true}
        dampingFactor={0.05}
      />

      {/* Rientro fluido della camera sul framing di default ad ogni cambio sistema */}
      <CameraRig systemId={systemId} controlsRef={controlsRef} />
    </>
  );
}

// ─── COMPONENTE PRINCIPALE (EXPORT) ──────────────────────────────────
export default function SpaceCanvas({ rawNodesJSON, systemTheme, systemId = "default-system", isWarping, warpState, warpColor, selectedId = null, onSelectId }: SpaceCanvasProps) {
  
  let overlayStyle = {};
  let overlayClasses = "duration-1000";
  let canvasClasses = "scale-100 opacity-100 rotate-0 blur-none duration-1000"; 
  
  if (warpState === "constellation" || warpState === "multiverse") {
    overlayStyle = { background: `radial-gradient(circle at center, #3b0764 0%, #000000 80%)` };
    overlayClasses = "duration-[1500ms] ease-in";
    
    if (isWarping) {
      canvasClasses = "scale-[5] rotate-[25deg] blur-2xl opacity-0 duration-[1500ms] ease-in";
    }
  } else if (warpState === "system") {
    overlayStyle = { background: `radial-gradient(circle at center, ${warpColor}90 0%, transparent 100%)` };
    overlayClasses = "duration-500 ease-in-out";
    
    if (isWarping) {
      canvasClasses = "scale-125 blur-sm opacity-20 duration-500 ease-in-out";
    }
  }

  return (
    <div className="w-full h-full relative bg-[#050505] overflow-hidden perspective-[1000px]">
      <div 
        className={`absolute inset-0 z-10 pointer-events-none transition-all ${overlayClasses} ${isWarping ? "opacity-100 mix-blend-screen" : "opacity-0"}`}
        style={overlayStyle}
      />
      
      <div className={`w-full h-full transition-all transform-gpu origin-center ${canvasClasses}`}>
        <Canvas camera={{ position: [0, 15, 30], fov: 45 }} gl={{ antialias: true }} dpr={[1, 2]} frameloop="always">
          <Scene 
            key={warpState === "constellation" ? rawNodesJSON : "scene"} 
            rawNodesJSON={rawNodesJSON}
            onSelectId={onSelectId}
            systemTheme={systemTheme}
            systemId={systemId}
            warpState={warpState}
            selectedId={selectedId}
          />
        </Canvas>
      </div>
    </div>
  );
}