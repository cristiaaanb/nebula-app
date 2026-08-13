"use client";

import { useEffect, useState } from "react";
import { getUtilizzoAction } from "@/app/universo/actions";

interface Utilizzo {
  universiUsati: number;
  limiteUniversi: number;
  contenutiUsati: number;
  limiteContenuti: number;
}

// 🛡️ Componente autosufficiente (fetch proprio): montato sia nella schermata
// "Spazio Inesplorato" (pre-check prima del Big Bang) sia nella sidebar della
// mappa già generata — costa una query leggera in più, evita di far risalire
// lo stato attraverso l'albero dei componenti per un indicatore così piccolo.
export default function UtilizzoIndicator() {
  const [utilizzo, setUtilizzo] = useState<Utilizzo | null>(null);

  useEffect(() => {
    getUtilizzoAction().then((res) => {
      if (res.success) {
        setUtilizzo({
          universiUsati: res.universiUsati!,
          limiteUniversi: res.limiteUniversi!,
          contenutiUsati: res.contenutiUsati!,
          limiteContenuti: res.limiteContenuti!,
        });
      }
    });
  }, []);

  if (!utilizzo) return null;

  return (
    <div className="text-[9px] uppercase tracking-widest text-white/25 whitespace-nowrap">
      {utilizzo.universiUsati}/{utilizzo.limiteUniversi} universi · {utilizzo.contenutiUsati}/{utilizzo.limiteContenuti} contenuti
    </div>
  );
}
