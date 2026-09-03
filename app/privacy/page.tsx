export default function Privacy() {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-200 py-12 px-4">
        <div className="max-w-3xl mx-auto prose prose-invert">
          <h1 className="text-3xl font-bold mb-8 text-white">Privacy Policy e Cookie</h1>
          
          <p className="text-slate-400 mb-6">
          La tua privacy è fondamentale per noi. L'infrastruttura di Nebula si appoggia ai servizi cloud di Vercel,
           Supabase e Railway per l'elaborazione e il salvataggio dei dati. I documenti caricati. I documenti caricati su Nebula vengono elaborati esclusivamente 
            per fornire il servizio richiesto (creazione di mappe, quiz e riassunti) momentaneamente vengono utilizzati 
            per addestrare modelli di Intelligenza Artificiale pubblici, essendo nebula ancora nella fase di beta testing.
            In futuro questi dati verranno utilizzati solo per il nostro servizio e non saranno più condivisi con terze parti.
          </p>
  
          <div className="flex flex-col gap-4 mt-8">
            <a 
              href="https://www.iubenda.com/privacy-policy/29376644" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 underline"
            >
              👉 Clicca qui per leggere l'Informativa sulla Privacy completa
            </a>
            
            <a 
              href="https://www.iubenda.com/privacy-policy/29376644/cookie-policy" 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 underline"
            >
              🍪 Clicca qui per leggere la Cookie Policy completa
            </a>
          </div>
        </div>
      </main>
    );
  }