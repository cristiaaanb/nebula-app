import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="w-full border-t border-slate-800 bg-slate-950 py-6 mt-auto z-50 relative">
      <div className="container mx-auto px-4 flex flex-col md:flex-row justify-center items-center gap-4 text-sm text-slate-400">
        <p>© {new Date().getFullYear()} Nebula. Tutti i diritti riservati.</p>
        <div className="flex gap-4">
          
          {/* ECCO L'ERRORE RISOLTO: Ora punta alla TUA pagina, non a Iubenda */}
          <Link href="/privacy" className="hover:text-white transition-colors">
            Privacy Policy
          </Link>
          
          {/* La cookie policy va bene lasciarla diretta a Iubenda */}
          <a 
            href="https://www.iubenda.com/privacy-policy/29376644/cookie-policy" 
            target="_blank" 
            rel="noopener noreferrer" 
            className="hover:text-white transition-colors"
          >
            Cookie Policy
          </a>
          
          <Link href="/termini" className="hover:text-white transition-colors">
            Termini e Condizioni
          </Link>
          
        </div>
      </div>
    </footer>
  );
}