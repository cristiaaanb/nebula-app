"use client";

import { useState, useEffect } from "react";
import { NodeData } from "@/app/types";
import { useParams } from "next/navigation";
import { generateContentAction, salvaProgressoStudio, getUltimoTentativoAction } from "@/app/universo/actions";

interface LearningHubProps {
  topic: NodeData;
  systemName: string;
  universoId?: string;
  onClose: () => void;
  onNodeUpdate?: (nodeId: string, updates: Partial<NodeData>) => void;
}

type ViewState = "generate" | "summary" | "quiz" | "flashcards";

interface UltimoTentativo {
  tipoAttivita: string;
  punteggio: string | null;
  dataTentativo: string;
  mistakes: string[];
}

export default function LearningHub({ topic, systemName, universoId: propUniversoId = "", onClose, onNodeUpdate }: LearningHubProps) {

  const params = useParams();
  const universoId = (params?.id as string) || propUniversoId;

  // FIX TAB INTELLIGENTE: Apre il tab giusto se la teoria non è stata generata
  const [activeView, setActiveView] = useState<ViewState>(() => {
    if (!topic.isGenerated || !topic.content) return "generate";
    if (topic.content.summary && topic.content.summary.length > 0) return "summary";
    if (topic.content.quiz && topic.content.quiz.length > 0) return "quiz";
    if (topic.content.flashcards && topic.content.flashcards.length > 0) return "flashcards";
    return "generate";
  });

  // 🛡️ Riepilogo prima di riaprire un pianeta già esplorato: mai rigenerare
  // automaticamente, la generazione parte solo dal click esplicito su "Nuovo quiz"
  const [checkingTentativo, setCheckingTentativo] = useState(!!topic.isGenerated);
  const [showRiepilogo, setShowRiepilogo] = useState(false);
  const [ultimoTentativo, setUltimoTentativo] = useState<UltimoTentativo | null>(null);
  // Quiz abbandonato a metà (nessun tentativo completato, ma quizProgress presente)
  const [showResumePrompt, setShowResumePrompt] = useState(false);
  // "Ripassa" apre il quiz in sola lettura (nessuna interazione, nessun nuovo salvataggio)
  const [isReviewMode, setIsReviewMode] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!topic.isGenerated) {
      setCheckingTentativo(false);
      setShowRiepilogo(false);
      setShowResumePrompt(false);
      return;
    }
    setCheckingTentativo(true);
    getUltimoTentativoAction(universoId, topic.id).then((res) => {
      if (cancelled) return;
      if (topic.quizProgress) {
        // 🛡️ Priorità assoluta: un tentativo abbandonato a metà è sempre più
        // recente di qualunque record completato in cronologia_studio (che
        // potrebbe risalire a un tentativo precedente). Senza questa priorità,
        // riaprire il pianeta mostrava sempre il vecchio riepilogo storico e
        // ignorava silenziosamente il quiz lasciato a metà.
        setShowRiepilogo(false);
        setShowResumePrompt(true);
      } else if (res.found) {
        setUltimoTentativo({
          tipoAttivita: res.tipoAttivita,
          punteggio: res.punteggio,
          dataTentativo: res.dataTentativo,
          mistakes: res.mistakes,
        });
        setShowRiepilogo(true);
        setShowResumePrompt(false);
      } else {
        setShowRiepilogo(false);
        setShowResumePrompt(false);
      }
      setCheckingTentativo(false);
    });
    return () => { cancelled = true; };
  }, [topic.id, topic.isGenerated, universoId]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [targetContentType, setTargetContentType] = useState<"summary" | "quiz" | "flashcards" | null>(null);
  const [difficulty, setDifficulty] = useState<"facile" | "medio" | "difficile">("medio");
  const [contentLength, setContentLength] = useState<5 | 10 | 20>(10);
  const [focusOnError, setFocusOnError] = useState(false); 

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [quizMistakes, setQuizMistakes] = useState<string[]>([]); 
  const [quizFinished, setQuizFinished] = useState(false);
  const [earnedXp, setEarnedXp] = useState<number | null>(null);
  
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flashcardsFinished, setFlashcardsFinished] = useState(false);

  const handleGenerate = async (overrideType?: ViewState, overrideMistakes?: string[], overrideFocusOnError?: boolean) => {
    setIsGenerating(true);
    const typeToGenerate = (overrideType || targetContentType || "summary") as ViewState;

    try {
      const effectiveFocusOnError = overrideFocusOnError ?? focusOnError;
      const mistakesToSend = overrideMistakes ?? (effectiveFocusOnError ? quizMistakes : []);
      const result = await generateContentAction(
        universoId,
        topic.id,
        topic.label,
        systemName, // 🚀 AGGIUNTO QUI! Lo passiamo all'azione
        typeToGenerate as "summary" | "quiz" | "flashcards",
        difficulty,
        contentLength,
        effectiveFocusOnError,
        mistakesToSend
      );

      if (!result.success) throw new Error(result.error);

      const updatedContent = { ...(topic.content || { summary: [], quiz: [], flashcards: [] }) };
      const generatedData = result.generated_content;

      if (typeToGenerate === "summary") updatedContent.summary = generatedData.summary || [];
      else if (typeToGenerate === "quiz") updatedContent.quiz = generatedData.quiz || [];
      else if (typeToGenerate === "flashcards") updatedContent.flashcards = generatedData.flashcards || [];

      // 🛡️ Nuova generazione: azzera anche un eventuale progresso quiz a metà
      // rimasto appeso (non ha più senso "riprendere" un quiz appena sostituito)
      onNodeUpdate?.(topic.id, { isGenerated: true, content: updatedContent, quizProgress: undefined });

      setIsReviewMode(false);
      setQuizFinished(false);
      setCurrentQuestionIndex(0);
      setSelectedAnswer(null);
      setQuizMistakes([]);
      setEarnedXp(null);

      setFlashcardsFinished(false);
      setFlashcardIndex(0);
      setIsFlipped(false);
      setFocusOnError(false);

      setActiveView(typeToGenerate);

    } catch (err) {
      console.error("Generazione fallita:", err);
      alert(err instanceof Error ? err.message : "Si è verificato un errore durante la connessione con l'IA. Riprova.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRipassa = () => {
    setShowRiepilogo(false);
    setIsReviewMode(true);
    setActiveView("quiz");
  };

  const handleNuovoQuiz = () => {
    // 🛡️ Non generare subito: porta alla stessa schermata "Quiz Completato"
    // (config difficoltà/lunghezza/errori) che si vede a fine quiz, popolata
    // con i dati del tentativo storico — la generazione parte solo quando
    // l'utente clicca esplicitamente "Crea Nuovo Quiz" da lì
    setShowRiepilogo(false);
    setIsReviewMode(false);
    setTargetContentType("quiz");
    setQuizMistakes(ultimoTentativo?.mistakes || []);
    setEarnedXp(null);
    setCurrentQuestionIndex(0);
    setSelectedAnswer(null);
    setQuizFinished(true);
    setActiveView("quiz");
  };

  const handleResumeQuiz = () => {
    const progress = topic.quizProgress;
    setShowResumePrompt(false);
    setIsReviewMode(false);
    setActiveView("quiz");
    setCurrentQuestionIndex(progress?.currentQuestionIndex || 0);
    setQuizMistakes(progress?.mistakes || []);
    setQuizFinished(false);
    setSelectedAnswer(null);
  };

  const handleRestartQuiz = () => {
    onNodeUpdate?.(topic.id, { quizProgress: undefined });
    setShowResumePrompt(false);
    setIsReviewMode(false);
    setActiveView("quiz");
    setCurrentQuestionIndex(0);
    setQuizMistakes([]);
    setQuizFinished(false);
    setSelectedAnswer(null);
  };

  const handleAnswerSubmit = (index: number) => {
    if (selectedAnswer !== null || isReviewMode) return;
    setSelectedAnswer(index);

    const isWrong = index !== topic.content?.quiz[currentQuestionIndex].correct;
    const updatedMistakes = isWrong
      ? [...quizMistakes, topic.content!.quiz[currentQuestionIndex].q]
      : quizMistakes;
    if (isWrong) {
      setQuizMistakes(updatedMistakes);
    }

    setTimeout(async () => {
      setSelectedAnswer(null);
      if (currentQuestionIndex < (topic.content?.quiz.length || 0) - 1) {
        const nextIndex = currentQuestionIndex + 1;
        setCurrentQuestionIndex(nextIndex);
        // 🛡️ Salva il progresso parziale: se l'utente abbandona ora (chiude il
        // pannello, torna indietro), alla riapertura potrà scegliere se
        // riprendere da qui o ricominciare, invece di perdere tutto in silenzio
        onNodeUpdate?.(topic.id, { quizProgress: { currentQuestionIndex: nextIndex, mistakes: updatedMistakes } });
      } else {
        setQuizFinished(true);
        try {
          const result = await salvaProgressoStudio(
            universoId,
            topic.id,
            "quiz",
            topic.content?.quiz.length || 0,
            updatedMistakes
          );
          if (result.success) {
            setEarnedXp(result.xpGuadagnati || 0);
          }
          // Tentativo concluso: niente più "riprendi da qui", da ora in poi
          // alla riapertura si vede sempre il riepilogo storico
          onNodeUpdate?.(topic.id, { quizProgress: undefined });
        } catch(e) { console.error("Errore salvataggio progresso"); }
      }
    }, 2000);
  };

  return (
    <div className="absolute top-4 right-4 bottom-4 w-[500px] bg-[#080808]/95 backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl flex flex-col z-50 overflow-hidden transform transition-all">
      <div className="flex items-center justify-between p-6 border-b border-white/10 relative shrink-0">
        <div className="absolute top-0 left-0 w-full h-1" style={{ backgroundColor: topic.color }} />
        <div>
          <span className="text-[10px] uppercase tracking-[0.3em] text-white/40 block mb-1">
            {systemName} • {topic.type}
          </span>
          <h2 className="text-2xl font-light text-white tracking-wide">{topic.label}</h2>
        </div>
        <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-white/10 text-white/50 transition-colors">✕</button>
      </div>

      {checkingTentativo ? (
        <div className="flex-1 flex items-center justify-center">
          <span className="text-white/30 text-xs uppercase tracking-[0.2em] animate-pulse">Verifica progressi...</span>
        </div>
      ) : showRiepilogo && ultimoTentativo ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 px-8 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-2xl">📖</div>
          <div>
            <h3 className="text-lg font-medium text-white mb-2">Hai già esplorato questo pianeta</h3>
            <p className="text-white/50 text-sm leading-relaxed">
              {ultimoTentativo.tipoAttivita === "quiz" ? "Quiz" : ultimoTentativo.tipoAttivita}
              {ultimoTentativo.punteggio ? ` — ${ultimoTentativo.punteggio}` : ""}
              <br />
              {new Date(ultimoTentativo.dataTentativo).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })}
            </p>
          </div>
          <div className="flex gap-3 w-full max-w-xs">
            <button onClick={handleRipassa} className="flex-1 py-3 rounded-xl border border-white/10 text-white/80 text-sm hover:bg-white/5 transition-all">
              Ripassa
            </button>
            <button onClick={handleNuovoQuiz} className="flex-1 py-3 rounded-xl text-black text-sm font-medium hover:scale-[1.02] transition-all" style={{ backgroundColor: topic.color }}>
              Nuovo quiz
            </button>
          </div>
        </div>
      ) : showResumePrompt ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6 px-8 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-2xl">⏸️</div>
          <div>
            <h3 className="text-lg font-medium text-white mb-2">Quiz interrotto a metà</h3>
            <p className="text-white/50 text-sm leading-relaxed">
              Eri arrivato alla domanda {(topic.quizProgress?.currentQuestionIndex || 0) + 1} di {topic.content?.quiz.length || 0}.
            </p>
          </div>
          <div className="flex gap-3 w-full max-w-xs">
            <button onClick={handleRestartQuiz} className="flex-1 py-3 rounded-xl border border-white/10 text-white/80 text-sm hover:bg-white/5 transition-all">
              Inizia da capo
            </button>
            <button onClick={handleResumeQuiz} className="flex-1 py-3 rounded-xl text-black text-sm font-medium hover:scale-[1.02] transition-all" style={{ backgroundColor: topic.color }}>
              Riprendi
            </button>
          </div>
        </div>
      ) : (
        <>
      {topic.isGenerated && (
        <div className="flex px-6 pt-4 border-b border-white/[0.05] gap-4 shrink-0 items-center justify-between">
          <div className="flex gap-6">
          {(["summary", "quiz", "flashcards"] as ViewState[]).map(v => {
            if (v === "generate") return null; 
            const contentKey = v === "summary" ? "summary" : (v as "quiz" | "flashcards");
            const hasContent = topic.content && topic.content[contentKey] && topic.content[contentKey]!.length > 0;

            return (
              <button 
                key={v} 
                onClick={() => {
                  if (hasContent) {
                      setActiveView(v);
                      setTargetContentType(v as any);
                      setIsReviewMode(false);
                      if (v === "quiz") { setCurrentQuestionIndex(0); setQuizFinished(false); setSelectedAnswer(null); setEarnedXp(null); }
                      if (v === "flashcards") { setFlashcardIndex(0); setFlashcardsFinished(false); setIsFlipped(false); }
                    } else {
                      setTargetContentType(v as any);
                      setActiveView("generate");
                    }
                  }}
                  className={`pb-3 text-xs uppercase tracking-[0.15em] transition-all relative ${activeView === v ? "text-white font-medium" : "text-white/30 hover:text-white/60"}`}
                >
                  {v === "summary" ? "Teoria" : v}
                  {activeView === v && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.5)]" />}
                </button>
              );
            })}
          </div>
          <button onClick={() => setActiveView("generate")} 
            className="pb-3 text-[10px] uppercase tracking-widest text-white/30 hover:text-white transition-colors flex items-center gap-1">
            ⛭ Parametri IA
          </button>
        </div>
      )}

      <div className="flex-1 p-6 overflow-y-auto overflow-x-hidden" style={{ scrollbarWidth: 'thin', scrollbarColor: `${topic.color} transparent` }}>
        {activeView === "generate" && (
          <div className="flex flex-col gap-6 animate-fade-in">
             <p className="text-white/60 text-sm">
              {topic.isGenerated ? "Rigenera i contenuti per questo argomento con nuovi parametri." : "Questo nodo non è ancora stato esplorato. Scegli come farti guidare dall'IA."}
            </p>
            <div className="space-y-6 bg-white/[0.02] p-5 rounded-xl border border-white/[0.05]">
              <div>
                <label className="text-[10px] uppercase text-white/40 mb-3 block tracking-widest">1. Modalità di Studio</label>
                <div className="grid grid-cols-3 gap-2">
                  {[ { id: "summary", label: "Teoria", icon: "📄" }, { id: "quiz", label: "Quiz", icon: "🎯" }, { id: "flashcards", label: "Cards", icon: "🎴" } ].map(type => (
                    <button key={type.id} onClick={() => setTargetContentType(type.id as any)}
                      className={`py-4 flex flex-col items-center gap-2 rounded-lg border transition-all ${targetContentType === type.id ? "bg-white/10 border-white/40 text-white" : "bg-transparent border-white/5 text-white/40 hover:border-white/20"}`}>
                      <span className="text-xl">{type.icon}</span><span className="text-xs font-medium">{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[10px] uppercase text-white/40 mb-2 block tracking-widest">2. Livello di Dettaglio</label>
                <div className="flex gap-2 bg-black/40 p-1 rounded-lg border border-white/5">
                  {["facile", "medio", "difficile"].map(lvl => (
                    <button key={lvl} onClick={() => setDifficulty(lvl as any)}
                      className={`flex-1 py-2 text-xs uppercase tracking-wider rounded transition-all ${difficulty === lvl ? "bg-white/15 text-white shadow-md" : "text-white/30 hover:text-white/50"}`}>{lvl}</button>
                  ))}
                </div>
              </div>
              {targetContentType && (
                <div className="animate-fade-in">
                  <label className="text-[10px] uppercase text-white/40 mb-2 block tracking-widest">3. Quantità / Estensione</label>
                  <div className="flex gap-2 bg-black/40 p-1 rounded-lg border border-white/5">
                    {[5, 10, 20].map(len => (
                      <button key={len} onClick={() => setContentLength(len as any)}
                        className={`flex-1 py-2 text-[10px] uppercase tracking-wider rounded transition-all ${contentLength === len ? "bg-white/15 text-white shadow-md" : "text-white/30 hover:text-white/50"}`}>
                        {targetContentType === 'summary' 
                          ? (len === 5 ? 'Sintetico' : len === 10 ? 'Normale' : 'Esteso') 
                          : `${len} ${targetContentType === 'quiz' ? 'Domande' : 'Cards'}`}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <button onClick={() => handleGenerate()} disabled={isGenerating || !targetContentType}
              className="w-full py-4 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-3 text-black hover:scale-[1.02] active:scale-95 disabled:opacity-20 disabled:pointer-events-none"
              style={{ backgroundColor: topic.color }}>
              {isGenerating ? (
                <span className="animate-pulse">Sintetizzando Dati IA...</span>
              ) : (
                `Genera ${targetContentType ? (targetContentType === 'summary' ? 'Teoria' : targetContentType) : 'Seleziona Modo'} ✦`
              )}
            </button>
          </div>
        )}

        {activeView === "summary" && topic.content && (
          <div className="space-y-4 text-white/80 text-sm leading-relaxed animate-fade-in flex flex-col h-full">
            <div className="flex-1 space-y-4">
              {topic.content.summary.map((par: string, i: number) => <p key={i}>{par}</p>)}
            </div>
            <div className="mt-8 pt-6 border-t border-white/5 flex gap-2">
              <button onClick={() => { setActiveView("flashcards"); setTargetContentType("flashcards"); }} className="flex-1 py-3 rounded-lg border border-white/10 text-xs text-white/70 hover:text-white hover:bg-white/5 transition-all">
                Ripassa (Flashcards)
              </button>
              <button onClick={() => { setActiveView("quiz"); setTargetContentType("quiz"); }} className="flex-1 py-3 rounded-lg border border-white/10 text-xs text-white/70 hover:text-white hover:bg-white/5 transition-all">
                Mettiti alla prova (Quiz)
              </button>
            </div>
          </div>
        )}

        {activeView === "quiz" && topic.content && isReviewMode && (
          <div className="flex flex-col gap-4 h-full overflow-y-auto animate-fade-in">
            <p className="text-white/40 text-xs uppercase tracking-widest mb-1">Ripasso · sola lettura</p>
            {topic.content.quiz.map((q, i) => {
              const sbagliataInPassato = ultimoTentativo?.mistakes.includes(q.q) ?? false;
              return (
                <div key={i} className="p-4 rounded-xl border border-white/10 bg-white/[0.02]">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <h4 className="text-sm font-medium text-white leading-snug">{i + 1}. {q.q}</h4>
                    {sbagliataInPassato && (
                      <span className="shrink-0 text-[9px] uppercase tracking-wider text-red-400 bg-red-500/10 border border-red-500/20 px-2 py-1 rounded-full">
                        Sbagliata in passato
                      </span>
                    )}
                  </div>
                  <div className="space-y-2">
                    {q.options.map((opt, oi) => (
                      <div
                        key={oi}
                        className={`text-xs p-2.5 rounded-lg border ${oi === q.correct ? "bg-green-500/10 border-green-500/30 text-green-400" : "bg-white/[0.01] border-white/5 text-white/40"}`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeView === "quiz" && topic.content && !isReviewMode && (
          <div className="flex flex-col h-full animate-fade-in">
             {!quizFinished ? (
              <>
                <span className="text-white/30 text-xs mb-4 block">Domanda {currentQuestionIndex + 1} di {topic.content.quiz.length}</span>
                <h3 className="text-lg font-medium text-white mb-6 leading-snug">{topic.content.quiz[currentQuestionIndex]?.q}</h3>
                <div className="space-y-3 flex-1">
                  {topic.content.quiz[currentQuestionIndex]?.options.map((opt: string, i: number) => {
                    const isCorrect = i === topic.content!.quiz[currentQuestionIndex].correct;
                    const isSelected = selectedAnswer === i;
                    let btnStyle = "bg-white/[0.03] border-white/10 hover:bg-white/[0.08] text-white/80";
                    if (selectedAnswer !== null) {
                      if (isCorrect) btnStyle = "bg-green-500/20 border-green-500/50 text-green-400";
                      else if (isSelected) btnStyle = "bg-red-500/20 border-red-500/50 text-red-400";
                      else btnStyle = "bg-white/[0.01] border-white/5 text-white/30 opacity-50";
                    }
                    return (
                      <button key={i} onClick={() => handleAnswerSubmit(i)} disabled={selectedAnswer !== null}
                        className={`w-full text-left p-4 rounded-xl border transition-all duration-300 ${btnStyle}`}>{opt}</button>
                    );
                  })}
                </div>
                {selectedAnswer !== null && (
                  <div className="mt-6 p-4 rounded-xl bg-white/5 border border-white/10 animate-fade-in">
                    <span className="text-[10px] uppercase text-white/40 block mb-1">Feedback Tutor IA</span>
                    <p className="text-sm text-white/80">{topic.content.quiz[currentQuestionIndex].exp}</p>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center h-full gap-6 animate-fade-in pb-8">
                <div className="flex flex-col items-center mt-4 text-center">
                  <div className="w-24 h-24 rounded-full border-4 flex items-center justify-center text-3xl font-light mb-4 shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                       style={{ borderColor: quizMistakes.length === 0 ? '#22c55e' : topic.color, color: quizMistakes.length === 0 ? '#22c55e' : 'white' }}>
                    {topic.content.quiz.length - quizMistakes.length}/{topic.content.quiz.length}
                  </div>
                  <h3 className="text-xl font-medium text-white tracking-wide">Quiz Completato</h3>
                  {earnedXp !== null && <div className="text-green-400 text-2xl animate-bounce mt-3 font-bold">+{earnedXp} XP!</div>}
                  <p className="text-white/50 text-sm mt-2">Hai commesso {quizMistakes.length} errori.</p>
                </div>
                <div className="w-full bg-white/[0.02] p-6 rounded-2xl border border-white/[0.05] space-y-4">
                  <span className="text-[10px] uppercase tracking-widest text-white/40">Continua l'allenamento</span>
                  {quizMistakes.length > 0 && (
                    <label className="flex items-center gap-3 cursor-pointer group">
                      <input type="checkbox" checked={focusOnError} onChange={(e) => setFocusOnError(e.target.checked)}
                        className="w-4 h-4 rounded border-white/20 bg-transparent text-indigo-500 focus:ring-0 cursor-pointer" />
                      <span className={`text-sm transition-colors ${focusOnError ? "text-white" : "text-white/50 group-hover:text-white/80"}`}>
                        Quiz basato solo sui miei errori
                      </span>
                    </label>
                  )}
                  <div className="flex flex-col gap-3">
                    <div className="flex gap-2 bg-black/40 p-1 rounded-lg border border-white/5">
                      {["facile", "medio", "difficile"].map(lvl => (
                        <button key={lvl} onClick={() => setDifficulty(lvl as any)}
                          className={`flex-1 py-1.5 text-[10px] uppercase tracking-wider rounded transition-all ${difficulty === lvl ? "bg-white/15 text-white shadow-md" : "text-white/30 hover:text-white/60"}`}>
                          {lvl}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 bg-black/40 p-1 rounded-lg border border-white/5">
                      {[5, 10, 20].map(len => (
                        <button key={len} onClick={() => setContentLength(len as any)}
                          className={`flex-1 py-1.5 text-[10px] uppercase tracking-wider rounded transition-all ${contentLength === len ? "bg-white/15 text-white shadow-md" : "text-white/30 hover:text-white/60"}`}>
                          {len} Domande
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => handleGenerate("quiz")} disabled={isGenerating}
                    className="w-full py-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm transition-all flex items-center justify-center gap-2">
                    {isGenerating ? <><span className="w-4 h-4 rounded-full border border-t-white animate-spin"/> Generazione...</> : <><span className="text-lg">↻</span> Crea Nuovo Quiz ✦</>}
                  </button>
                </div>
                <button onClick={() => { setQuizFinished(false); setCurrentQuestionIndex(0); setQuizMistakes([]); setSelectedAnswer(null); setEarnedXp(null); }}
                  className="text-white/30 text-xs hover:text-white transition-colors uppercase tracking-widest mt-auto mb-2 p-3">
                  Ripeti stesso identico quiz
                </button>
              </div>
            )}
          </div>
        )}

        {activeView === "flashcards" && topic.content && topic.content.flashcards && topic.content.flashcards.length > 0 && (
          <div className="flex flex-col items-center justify-center h-full animate-fade-in py-8">
            {!flashcardsFinished ? (
              <>
                <div className="w-full aspect-[4/3] relative cursor-pointer group [perspective:1000px]" onClick={() => setIsFlipped(!isFlipped)}>
                  <div className={`w-full h-full transition-all duration-500 [transform-style:preserve-3d] ${isFlipped ? "[transform:rotateY(180deg)]" : ""}`}>
                    <div className="absolute inset-0 [backface-visibility:hidden] bg-white/5 border border-white/10 rounded-2xl flex flex-col items-center justify-center p-6 text-center group-hover:border-white/20 transition-colors shadow-lg overflow-y-auto">
                      <h3 className="text-xl font-light text-white leading-snug max-h-full whitespace-pre-line">
                        {topic.content.flashcards[flashcardIndex]?.front}
                      </h3>
                      <span className="absolute bottom-3 right-5 text-[9px] text-white/20 uppercase tracking-widest">Clicca per girare</span>
                    </div>
                    <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] bg-[#111] border border-white/20 rounded-2xl flex flex-col p-6 shadow-lg">
                      <div className="flex-1 overflow-y-auto pr-1 text-center flex items-center justify-center">
                        <p className="text-sm text-white/90 leading-relaxed whitespace-pre-line select-text">
                          {topic.content.flashcards[flashcardIndex]?.back?.replace(/\*\*/g, "")?.replace(/\*/g, "•")}
                        </p>
                      </div>
                      <span className="text-[9px] text-white/20 uppercase tracking-widest text-center mt-2 block shrink-0">Risposta</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-6 mt-6 shrink-0">
                  <button 
                    onClick={(e) => { e.stopPropagation(); setFlashcardIndex(prev => Math.max(0, prev - 1)); setIsFlipped(false); }}
                    disabled={flashcardIndex === 0}
                    className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/5 disabled:opacity-20 transition-all"
                  >
                    ←
                  </button>
                  <span className="text-xs text-white/30 font-mono tracking-widest">{flashcardIndex + 1} / {topic.content.flashcards.length}</span>
                  <button 
                    onClick={(e) => { 
                      e.stopPropagation(); 
                      if (flashcardIndex < (topic.content?.flashcards.length || 0) - 1) { 
                        setFlashcardIndex(p => p + 1); 
                        setIsFlipped(false); 
                      } else { 
                        setFlashcardsFinished(true); 
                      }
                    }}
                    className="w-10 h-10 rounded-full border border-white/10 flex items-center justify-center text-white/50 hover:text-white hover:bg-white/5 transition-all"
                  >
                    →
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center text-center w-full h-full animate-fade-in pt-4">
                <div className="w-24 h-24 rounded-full border-4 border-white text-white flex items-center justify-center text-3xl font-light mb-4 shadow-[0_0_20px_rgba(255,255,255,0.1)]">
                  {topic.content.flashcards.length}
                </div>
                <h3 className="text-xl font-medium text-white tracking-wide">Mazzo Completato</h3>
                <p className="text-white/50 text-sm mt-1 mb-10">Ottimo ripasso!</p>
                <button onClick={() => { setFlashcardIndex(0); setFlashcardsFinished(false); setIsFlipped(false); }}
                    className="py-3 px-8 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-all flex items-center justify-center gap-2">
                    <span className="text-lg">↻</span> Ripeti Mazzo
                </button>
              </div>
            )}
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
}