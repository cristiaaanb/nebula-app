export default function Termini() {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-200 py-12 px-4">
        <div className="max-w-3xl mx-auto prose prose-invert">
          <h1 className="text-3xl font-bold mb-8 text-white">Termini e Condizioni</h1>
          
          <h2 className="text-xl font-semibold mt-8 mb-4 text-white">1. Premessa e Fase Beta</h2>
          <p className="text-slate-400 mb-6">
            Attualmente Nebula è in fase di "Beta Testing". Il servizio è fornito "così com'è" (As-Is) e "come disponibile". 
            Non garantiamo l'assenza di bug, interruzioni del servizio o perdita temporanea di dati. L'utente accetta di utilizzare la piattaforma a proprio rischio.
          </p>
  
          <h2 className="text-xl font-semibold mt-8 mb-4 text-white">2. Intelligenza Artificiale e Allucinazioni</h2>
          <p className="text-slate-400 mb-6">
            Nebula utilizza tecnologie di Intelligenza Artificiale (AI) per generare riassunti, quiz e mappe concettuali. 
            Pur impegnandoci a fornire il miglior servizio possibile, l'utente riconosce e accetta che l'AI può generare contenuti imprecisi, errati o incompleti. 
            Il materiale generato deve essere considerato un supporto allo studio. Nebula non si assume responsabilità per l'esito di esami basati sull'uso della piattaforma.
          </p>
  
          <h2 className="text-xl font-semibold mt-8 mb-4 text-white">3. Responsabilità sui Materiali Caricati</h2>
          <p className="text-slate-400 mb-6">
            L'utente è l'unico responsabile per i documenti caricati. Caricando un documento, l'utente dichiara di possedere i diritti o le autorizzazioni per l'uso. 
            Nebula non rivendica proprietà sui file e non li usa per addestrare IA. Ci riserviamo il diritto di sospendere l'account in caso di violazione del copyright.
          </p>
        </div>
      </main>
    );
  }