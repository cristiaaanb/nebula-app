"use server";

import { createServerClient } from "@supabase/ssr";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/app/login/actions"; // Usa la funzione di auth che abbiamo creato


// Funzione helper per aprire il database
async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll() { return cookieStore.getAll(); } } }
  );
}

// 🛡️ Client con la service key: bypassa le RLS. Usato SOLO dopo aver
// verificato manualmente l'ownership nel codice (mai esposto al client,
// mai importato con prefisso NEXT_PUBLIC_).
function getSupabaseAdmin() {
  return createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}

// 🛡️ Il fallback su 127.0.0.1 serve solo in sviluppo locale: se manca in
// produzione (es. Vercel), ogni chiamata al backend Python fallirebbe perché
// il servizio non esiste sull'infrastruttura serverless. Logghiamo forte
// invece di lasciarlo passare in silenzio.
function getPythonApiUrl(): string {
  const url = process.env.PYTHON_BACKEND_URL;
  if (!url && process.env.NODE_ENV === "production") {
    console.error("⚠️ PYTHON_BACKEND_URL non configurato in produzione: le chiamate al backend IA falliranno.");
  }
  return url || "http://127.0.0.1:8000";
}

// 🛡️ Segreto condiviso col backend Python: senza, il backend risponde 401.
// Letto solo da process.env (mai NEXT_PUBLIC_), resta lato server.
function getPythonApiHeaders(): Record<string, string> {
  const secret = process.env.BACKEND_SHARED_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    console.error("⚠️ BACKEND_SHARED_SECRET non configurato in produzione: le chiamate al backend IA verranno rifiutate (401).");
  }
  return {
    "Content-Type": "application/json",
    ...(secret ? { "X-Nebula-Secret": secret } : {}),
  };
}

// 🛡️ FastAPI incapsula ogni HTTPException in JSON tipo {"detail": "messaggio"}.
// Senza questo, il testo grezzo della risposta (compreso {"detail":...}) finiva
// mostrato all'utente così com'è — vanificando i messaggi comprensibili scritti
// lato Python (limite raggiunto, PDF illeggibile, ecc.).
async function estraiMessaggioErrore(response: Response): Promise<string> {
  const testoGrezzo = await response.text();
  try {
    const parsed = JSON.parse(testoGrezzo);
    if (parsed && typeof parsed.detail === "string") return parsed.detail;
  } catch {
    // Non era JSON: usiamo il testo grezzo così com'è
  }
  return testoGrezzo;
}

// 1. AZIONE: CREA UN NUOVO UNIVERSO (Materia)
export async function creaUniversoAction(formData: FormData) {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const nome = formData.get("nome") as string;
  const descrizione = formData.get("descrizione") as string;

  // Inserisci nel cassetto degli universi
  const { data, error } = await supabase
    .from("universi")
    .insert([{ nome, descrizione, user_id: user.id }])
    .select()
    .single();

  if (data) {
    // Ci teletrasportiamo direttamente nel nuovo universo creato!
    redirect(`/universo/${data.id}`);
  }
}

// 2. AZIONE: CARICA UN FILE (PDF, Audio, Immagini...)
// 2. AZIONE: CARICA UN FILE (Blindata con percorso_file)
export async function caricaMaterialeAction(formData: FormData) {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Non autorizzato" };

  const file = formData.get("file") as File;
  const universo_id = formData.get("universo_id") as string;

  // 🛡️ Verifica che l'universo appartenga all'utente
  const { data: universo, error: uniCheckError } = await supabase
    .from('universi')
    .select('user_id')
    .eq('id', universo_id)
    .single();

  if (uniCheckError || !universo) return { error: "Universo non trovato." };
  if (universo.user_id !== user.id) return { error: "Azione non permessa." };

  if (!file || file.size === 0) return { error: "Nessun file selezionato" };

  // 🚀 Questo è il percorso esatto che ci serve salvare!
  const filePath = `${user.id}/${universo_id}/${Math.random()}-${file.name}`;

  // Spara il file nel magazzino "materiali"
  const { error: uploadError } = await supabase.storage
    .from("materiali")
    .upload(filePath, file);

  if (uploadError) throw new Error("Errore durante il caricamento spaziale");

  // 🛡️ Il bucket è privato: niente più public URL salvato in chiaro nel DB.
  // Il file si scarica solo generando un signed URL al momento (vedi
  // getMaterialeUrlAction), a partire da percorso_file.
  const { error: dbError } = await supabase.from("materiali").insert([{
    universo_id,
    user_id: user.id,
    nome_file: file.name,
    tipo: file.type || 'Sconosciuto',
    url: "",
    percorso_file: filePath
  }]);

  if (dbError) throw new Error("Errore durante il salvataggio nel database");

  revalidatePath(`/universo/${universo_id}`);
  return { success: true };
}

// 2b. AZIONE: OTTIENI UN LINK TEMPORANEO PER APRIRE/SCARICARE UN MATERIALE
// Il bucket "materiali" è privato: niente più URL permanenti nel DB.
// Per i link esterni (tipo 'link') restituiamo l'url salvato così com'è.
// Per i file restituiamo un signed URL generato al momento, a scadenza breve.
export async function getMaterialeUrlAction(materialeId: string) {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Non autorizzato." };

  const { data: materiale, error: matError } = await supabase
    .from("materiali")
    .select("user_id, tipo, url, percorso_file")
    .eq("id", materialeId)
    .single();

  if (matError || !materiale) return { error: "Materiale non trovato." };
  if (materiale.user_id !== user.id) return { error: "Azione non permessa." };

  if (materiale.tipo === "link") {
    return { success: true, url: materiale.url };
  }

  if (!materiale.percorso_file) return { error: "File non disponibile." };

  const admin = getSupabaseAdmin();
  const { data: signed, error: signError } = await admin.storage
    .from("materiali")
    .createSignedUrl(materiale.percorso_file, 60); // 60 secondi, giusto il tempo di aprirlo

  if (signError || !signed) return { error: "Impossibile generare il link al file." };

  return { success: true, url: signed.signedUrl };
}


// 5. AZIONE: DISTRUGGI UNIVERSO (Pulizia perfetta)
export async function deleteUniverseAction(universeId: string) {
  const supabase = await getSupabase();

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Non autorizzato. Sessione scaduta." };

  const { data: checkUni, error: checkError } = await supabase
    .from('universi')
    .select('user_id') 
    .eq('id', universeId)
    .single();

  if (checkError || !checkUni) return { error: "Universo non trovato." };
  if (checkUni.user_id !== user.id) return { error: "Azione non permessa." };

  // 1. Eliminiamo i file fisici dallo Storage
  // 🚀 ORA PESCHIAMO IL PERCORSO ESATTO
  const { data: materiali, error: matError } = await supabase
    .from('materiali')
    .select('percorso_file')
    .eq('universo_id', universeId)
    .not('percorso_file', 'is', null); // Solo quelli che hanno un file fisico

  if (!matError && materiali && materiali.length > 0) {
    const filePathsToDelete = materiali.map(m => m.percorso_file);

    if (filePathsToDelete.length > 0) {
      // Usiamo il percorso esatto per distruggere i file! Colpo da cecchino.
      const { error: storageError } = await supabase.storage
        .from('materiali') 
        .remove(filePathsToDelete);
        
      if (storageError) console.error("Errore storage:", storageError);
    }
  }

  // 2. Eliminiamo l'universo dal Database
  const { error: deleteError } = await supabase
    .from('universi')
    .delete()
    .eq('id', universeId);

  if (deleteError) return { error: "Errore durante la distruzione DB." };

  revalidatePath('/');
  return { success: true };
}

// 3. AZIONE: SALVA UN LINK ESTERNO
export async function salvaLinkAction(formData: FormData) {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const url = formData.get("url") as string;
  const nome_file = formData.get("nome_file") as string;
  const universo_id = formData.get("universo_id") as string;

  // 🛡️ Verifica che l'universo appartenga all'utente
  const { data: universo, error: uniCheckError } = await supabase
    .from('universi')
    .select('user_id')
    .eq('id', universo_id)
    .single();

  if (uniCheckError || !universo) return { error: "Universo non trovato." };
  if (universo.user_id !== user.id) return { error: "Azione non permessa." };

  await supabase.from("materiali").insert([{
    universo_id,
    user_id: user.id,
    nome_file,
    tipo: 'link',
    url
  }]);

  revalidatePath(`/universo/${universo_id}`);
}

// 5. AZIONE: ELIMINA MATERIALE
export async function eliminaMaterialeAction(materialeId: string, universoId: string, formData?: FormData) {
  try {
    const supabase = await getSupabase();

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return { error: "Non autorizzato. Fai il login." };

    // 🛡️ Verifica che il materiale appartenga all'utente prima di eliminarlo
    const { data: materiale, error: checkError } = await supabase
      .from("materiali")
      .select("user_id")
      .eq("id", materialeId)
      .single();

    if (checkError || !materiale) return { error: "Materiale non trovato." };
    if (materiale.user_id !== user.id) return { error: "Azione non permessa." };

    // Eliminiamo il record dal database
    const { error } = await supabase
      .from("materiali")
      .delete()
      .eq("id", materialeId);

    if (error) throw error;

    // Ricarichiamo la pagina per far sparire la card all'istante
    // (Non serve ritornare nulla, il revalidatePath aggiorna la UI da solo)
    revalidatePath(`/universo/${universoId}`);
  } catch (error) {
    console.error("Errore durante l'eliminazione:", error);
  }
}


// 4. AZIONE: GENERA CONTENUTI IA (RAG) TRAMITE PYTHON
// 7. AZIONE: GENERAZIONE CONTENUTI RAG + SALVATAGGIO AUTOMATICO AUTOMATICO
export async function generateContentAction(
  universoId: string,
  nodeId: string,
  topicName: string,
  systemName: string, // <-- 1
  contentType: "summary" | "quiz" | "flashcards", // <-- 2
  difficulty: string, // <-- 3
  length: number, // <-- 4
  focusOnError: boolean, // <-- 5
  mistakes: string[] // <-- 6 (Mancava questo nell'ordine della chiamata)
){
  try {
    const supabase = await getSupabase(); // Recupera il tuo client Supabase

    // 🛡️ Sicurezza: Chi sta premendo il bottone?
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return { success: false, error: "Non autorizzato. Fai il login." };

    // 🛡️ Verifica che l'universo appartenga all'utente PRIMA di chiamare il backend Python
    const { data: universo, error: uniCheckError } = await supabase
      .from('universi')
      .select('user_id')
      .eq('id', universoId)
      .single();

    if (uniCheckError || !universo) return { success: false, error: "Universo non trovato." };
    if (universo.user_id !== user.id) return { success: false, error: "Azione non permessa." };

    const pythonApiUrl = getPythonApiUrl();

    const payload = {
      universo_id: universoId,
      system_name: topicName,
      content_type: contentType,
      difficulty: difficulty,
      length: length,
      focus_on_error: focusOnError,
      mistakes: mistakes
    };

    console.log(`📡 Spedisco richiesta a Python per il pianeta: ${topicName}`);

    // 1. Chiamata al backend Python (Cache + Gemini)
    const response = await fetch(`${pythonApiUrl}/generate-node`, {
      method: 'POST',
      headers: getPythonApiHeaders(),
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(await estraiMessaggioErrore(response));
    }

    const data = await response.json();
    const generatedContent = data.generated_content;

    // ============================================================================
    // 🚀 LA MAGIA: SALVATAGGIO AUTOMATICO PERMANENTE SU SUPABASE
    // ============================================================================
    // 2. Prendiamo la mappa stellare attuale dell'universo
    const { data: uniData } = await supabase
      .from('universi')
      .select('mappa_json')
      .eq('id', universoId)
      .single();

    if (uniData && uniData.mappa_json) {
      let mappa = uniData.mappa_json as any[];
      let trovato = false;

      // Navighiamo la struttura: Costellazioni -> Sistemi -> Nodi
      for (let constel of mappa) {
        for (let sys of constel.systems || []) {
          for (let node of sys.graph?.nodes || []) {
            
            // Se l'id corrisponde (o il nome del capitolo corrisponde)
            if (node.id === nodeId || node.label === topicName) {
              node.isGenerated = true; // Il pianeta ora è ufficialmente esplorato!
              
              if (!node.content) {
                node.content = { summary: [], quiz: [], flashcards: [] };
              }

              // Iniettiamo chirurgicamente solo la parte che abbiamo generato
              if (contentType === "summary") node.content.summary = generatedContent.summary || [];
              else if (contentType === "quiz") node.content.quiz = generatedContent.quiz || [];
              else if (contentType === "flashcards") node.content.flashcards = generatedContent.flashcards || [];

              trovato = true;
              break;
            }
          }
          if (trovato) break;
        }
        if (trovato) break;
      }

      // 3. Se abbiamo aggiornato il pianeta, salviamo l'intera mappa sovrascrivendola
      if (trovato) {
        const { error: updateError } = await supabase
          .from('universi')
          .update({ mappa_json: mappa })
          .eq('id', universoId);
          
        if (updateError) console.error("⚠️ Errore salvataggio mappa:", updateError);
        else console.log("💾 Mappa aggiornata permanentemente nel Database!");
      }
    }
    // ============================================================================

    return { 
      success: true, 
      generated_content: generatedContent 
    };

  } catch (error: any) {
    console.error("❌ Errore generateContentAction:", error);
    return { success: false, error: error.message || "Errore di connessione." };
  }
}

// 6. AZIONE: IL BIG BANG (Avvio Generazione Mappa Iniziale — Fire-and-Forget)
// 🚀 Non aspetta più il risultato: il backend Python risponde subito con un
// ack e genera in background, scrivendo LUI STESSO mappa_json/stato_generazione
// su Supabase (vedi main.py). Se scrivessimo mappa_json anche da qui, le due
// scritture si sovrascriverebbero a vicenda in modo incoerente.
export async function inizializzaUniversoAction(universoId: string, themeColor: string = "#6366f1") {
  const supabase = await getSupabase();

  // 🛡️ Sicurezza: Chi sta premendo il bottone?
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { error: "Non autorizzato. Fai il login." };

  try {
    const pythonApiUrl = getPythonApiUrl();

    const response = await fetch(`${pythonApiUrl}/init-universe`, {
      method: 'POST',
      headers: getPythonApiHeaders(),
      body: JSON.stringify({
        universo_id: universoId,
        theme_color: themeColor
      })
    });

    // 🛡️ 409 = il backend ha già un job attivo per questo universo (es. l'utente
    // ha ricaricato la pagina e ricliccato). NON è un errore da mostrare: per il
    // frontend è identico a "generazione avviata", si passa al polling.
    if (response.status === 409) {
      return { success: true, started: true, alreadyRunning: true };
    }

    if (!response.ok) {
      return { error: await estraiMessaggioErrore(response) };
    }

    return { success: true, started: true };

  } catch (error: any) {
    console.error("Errore critico Big Bang:", error);
    return { error: "Il server IA non risponde. Assicurati che Python sia acceso." };
  }
}

// 6b. AZIONE: STATO DELLA GENERAZIONE (per il polling di BigBangButton)
export async function getStatoUniversoAction(universoId: string) {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Non autorizzato." };

  const { data: universo, error } = await supabase
    .from('universi')
    .select('stato_generazione, errore_generazione')
    .eq('id', universoId)
    .eq('user_id', user.id)
    .single();

  if (error || !universo) return { error: "Universo non trovato." };

  return {
    success: true,
    stato: universo.stato_generazione as string,
    errore: universo.errore_generazione as string | null,
  };
}

// 🛡️ Duplica i numeri del piano "free" in LIMITI_PIANO (nebula-backend/main.py):
// qui non c'è un endpoint dedicato a leggere i limiti, quindi vanno tenuti
// allineati a mano finché non arriva il piano Pro e un vero endpoint di config.
const LIMITE_INIT_UNIVERSE_FREE = 10;
const LIMITE_GENERATE_NODE_FREE = 200;

// 6c. AZIONE: UTILIZZO MENSILE (per l'indicatore "X/10 universi · Y/200 contenuti")
export async function getUtilizzoAction() {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Non autorizzato." };

  const inizioMese = new Date();
  inizioMese.setUTCDate(1);
  inizioMese.setUTCHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from('utilizzo_gemini')
    .select('tipo_operazione, esito')
    .eq('user_id', user.id)
    .gte('creato_il', inizioMese.toISOString());

  if (error) return { error: "Impossibile leggere l'utilizzo." };

  // 🛡️ Stesso filtro del gate-check lato Python: 'errore_nostro' non conta.
  const conta = (tipo: string) =>
    (data || []).filter(r => r.tipo_operazione === tipo && (r.esito === 'ok' || r.esito === 'errore_contenuto')).length;

  return {
    success: true,
    universiUsati: conta('init_universe'),
    limiteUniversi: LIMITE_INIT_UNIVERSE_FREE,
    contenutiUsati: conta('generate_node'),
    limiteContenuti: LIMITE_GENERATE_NODE_FREE,
  };
}

export async function salvaProgressoStudio(
  universoId: string,
  nodoId: string,
  tipoAttivita: string,
  totaleDomande: number,
  erroriTesto: string[]
) {
  try {
    const supabase = await getSupabase();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Utente non autenticato");

    const risposteCorrette = totaleDomande - erroriTesto.length;
    const xp = tipoAttivita === 'quiz' ? 5 + (risposteCorrette * 15) : 20;

    // 🛡️ Supabase non lancia da solo un'eccezione sugli errori di query (es. RLS
    // che blocca l'insert): va controllato esplicitamente il campo "error",
    // altrimenti un insert silenziosamente fallito veniva riportato come successo
    const { error: cronologiaError } = await supabase.from('cronologia_studio').insert({
      user_id: user.id, universo_id: universoId, nodo_id: nodoId, tipo_attivita: tipoAttivita,
      punteggio: tipoAttivita === 'quiz' ? `${risposteCorrette}/${totaleDomande}` : null,
      xp_guadagnati: xp
    });

    if (cronologiaError) {
      console.error("Errore insert cronologia_studio:", cronologiaError);
      return { success: false, error: cronologiaError.message };
    }

    if (erroriTesto.length > 0) {
      const { error: erroriError } = await supabase.from('errori_studente').insert(erroriTesto.map(testo => ({
        user_id: user.id, universo_id: universoId, nodo_id: nodoId, domanda_testo: testo
      })));
      if (erroriError) console.error("Errore insert errori_studente:", erroriError);
    }

    return { success: true, xpGuadagnati: xp };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

// 8. AZIONE: RECUPERA L'ULTIMO TENTATIVO PER UN NODO (per il riepilogo prima di riaprirlo)
export async function getUltimoTentativoAction(universoId: string, nodoId: string) {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { found: false as const };

  // 🛡️ Verifica che l'universo appartenga all'utente
  const { data: universo } = await supabase
    .from('universi')
    .select('user_id')
    .eq('id', universoId)
    .eq('user_id', user.id)
    .single();

  if (!universo) return { found: false as const };

  const { data: ultimo, error: ultimoError } = await supabase
    .from('cronologia_studio')
    .select('tipo_attivita, punteggio, creato_il')
    .eq('universo_id', universoId)
    .eq('nodo_id', nodoId)
    .eq('user_id', user.id)
    .order('creato_il', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (ultimoError) console.error("Errore lettura cronologia_studio:", ultimoError);
  if (!ultimo) return { found: false as const };

  const { data: errori, error: erroriError } = await supabase
    .from('errori_studente')
    .select('domanda_testo')
    .eq('universo_id', universoId)
    .eq('nodo_id', nodoId)
    .eq('user_id', user.id);

  if (erroriError) console.error("Errore lettura errori_studente:", erroriError);

  return {
    found: true as const,
    tipoAttivita: ultimo.tipo_attivita as string,
    punteggio: ultimo.punteggio as string | null,
    dataTentativo: ultimo.creato_il as string,
    mistakes: (errori || []).map(e => e.domanda_testo as string),
  };
}

// 9. AZIONE: DATI PROFILO (XP totali, livello, universi creati, streak)
export async function getProfiloAction() {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: cronologia, error: cronologiaError } = await supabase
    .from('cronologia_studio')
    .select('xp_guadagnati, creato_il')
    .eq('user_id', user.id);

  if (cronologiaError) console.error("Errore lettura cronologia_studio (profilo):", cronologiaError);

  const { count: numeroUniversi } = await supabase
    .from('universi')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id);

  const righe = cronologia || [];
  const xpTotali = righe.reduce((tot, r) => tot + (r.xp_guadagnati || 0), 0);
  const livello = Math.floor(xpTotali / 100) + 1;

  // Streak: giorni consecutivi con almeno un'attività, contando a ritroso da oggi/ieri
  const giorniUnici = Array.from(
    new Set(righe.map(r => new Date(r.creato_il as string).toISOString().slice(0, 10)))
  ).sort().reverse();

  let streak = 0;
  if (giorniUnici.length > 0) {
    const oggi = new Date();
    oggi.setUTCHours(0, 0, 0, 0);
    const ultimoGiorno = new Date(`${giorniUnici[0]}T00:00:00Z`);
    const scartoGiorni = Math.round((oggi.getTime() - ultimoGiorno.getTime()) / 86400000);

    if (scartoGiorni <= 1) {
      let atteso = ultimoGiorno;
      for (const giorno of giorniUnici) {
        if (giorno === atteso.toISOString().slice(0, 10)) {
          streak++;
          atteso = new Date(atteso.getTime() - 86400000);
        } else break;
      }
    }
  }

  return {
    xpTotali,
    livello,
    numeroUniversi: numeroUniversi || 0,
    streak,
  };
}