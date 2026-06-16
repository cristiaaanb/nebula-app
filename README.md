# Project Nebula — Setup Guide

## Struttura File

Copia i file nelle posizioni corrette nel tuo progetto Next.js:

```
app/
├── page.tsx                          ← page.tsx (questo file)
├── components/
│   ├── SpaceCanvas.tsx               ← SpaceCanvas.tsx
│   └── LearningHub.tsx               ← LearningHub.tsx
└── api/
    └── nebula/
        └── route.ts                  ← route.ts
```

## Installazione Dipendenze

```bash
npm install three @react-three/fiber @react-three/drei @react-three/postprocessing
```

## Font (opzionale ma consigliato)

Aggiungi in `app/layout.tsx`:

```tsx
import { Cormorant_Garamond } from "next/font/google";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-cormorant",
});

export default function RootLayout({ children }) {
  return (
    <html lang="it" className={cormorant.variable}>
      <body>{children}</body>
    </html>
  );
}
```

## Configurazione API Key

Crea `.env.local` nella root del progetto:

```
ANTHROPIC_API_KEY=sk-ant-...
```

⚠️  Non committare mai questo file su Git. Aggiungilo a `.gitignore`.

## Avvio

```bash
npm run dev
```

---

## Cosa è cambiato rispetto alla versione originale

### Fix Critici
- **SSR Fix**: `SpaceCanvas` importato con `dynamic(..., { ssr: false })` — risolve il crash "Converting circular structure to JSON"
- **Posizioni pianeti deterministiche**: eliminato `Math.random()` nel `useMemo` che causava ricalcoli infiniti
- **Ref invece di useState per hover**: zero re-render non necessari nel loop Three.js

### Grafica
- Palette più scura e coerente (`#080808` vs `#020202`)
- Bloom ridotto (soglia 1.4, intensità 0.5) — meno "da giochino"
- Aberrazione cromatica quasi impercettibile (0.0005 base)
- Label nodi con tipografia serif (Cormorant Garamond)
- Sidebar più minimalista con bordi sottilissimi
- Schermata selezione esami riprogettata

### AI Integration
- Riassunto, Quiz e Flashcard generati da Claude tramite API Route sicura
- API key mai esposta al frontend
- Parsing JSON robusto con gestione errori
- Quiz adattivo: genera nuovo test focalizzato sugli errori precedenti
