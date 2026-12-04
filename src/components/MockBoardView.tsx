import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
} from 'lucide-react';
import {
  BoardFlashcard,
  RegulationDoc,
  BoardTrack,
  OralEvaluationResult,
} from '../types';

interface MockBoardViewProps {
  flashcards: BoardFlashcard[];
  regulations: RegulationDoc[];
  activeTrack: BoardTrack;
}

export const MockBoardView: React.FC<MockBoardViewProps> = ({
  flashcards,
  regulations,
  activeTrack,
}) => {
  const [selectedRegId, setSelectedRegId] = useState<string>('all');
  const [panelRole, setPanelRole] = useState<
    'Command Sergeant Major' | 'First Sergeant'
  >('Command Sergeant Major');
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [userTranscript, setUserTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<OralEvaluationResult | null>(
    null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechProducedTextRef = useRef<boolean>(false);
  const baseTranscriptRef = useRef<string>('');
  const latestTranscriptRef = useRef<string>('');

  useEffect(() => {
    latestTranscriptRef.current = userTranscript;
  }, [userTranscript]);

  // Cleanup mic stream on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const pool = flashcards.filter((c) => {
    const matchesReg =
      selectedRegId === 'all' || c.regulationId === selectedRegId;
    const matchesTrack =
      activeTrack === 'both' ||
      c.boardTrack === 'both' ||
      c.boardTrack === activeTrack;
    return matchesReg && matchesTrack;
  });

  const activeQuestion = pool[currentCardIndex % Math.max(1, pool.length)] || flashcards[0];

  // Countdown timer effect
  useEffect(() => {
    if (!isTimerRunning) return;
    if (timeLeft <= 0) {
      setIsTimerRunning(false);
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimerRunning, timeLeft]);

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const stopSpeechRecognition = async (): Promise<string> => {
    setIsListening(false);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      const recordedBlob = await new Promise<Blob | null>((resolve) => {
        recorder.onstop = () => {
          const mimeType = recorder.mimeType || 'audio/webm';
          const blob =
            audioChunksRef.current.length > 0
              ? new Blob(audioChunksRef.current, { type: mimeType })
              : null;
          resolve(blob);
        };
        try {
          recorder.stop();
        } catch {
          resolve(null);
        }
      });

      mediaRecorderRef.current = null;

      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }

      // If browser Web Speech API didn't capture text (or is in an iframe/Firefox/Safari), transcribe the recorded audio via Gemini
      if (recordedBlob && recordedBlob.size > 300 && !speechProducedTextRef.current) {
        setIsTranscribing(true);
        try {
          const base64Audio = await blobToBase64(recordedBlob);
          const res = await fetch('/api/ai/transcribe-audio', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: recordedBlob.type || 'audio/webm',
            }),
          });
          const data = await res.json();
          if (res.ok && data?.transcript) {
            const combined = [baseTranscriptRef.current.trim(), data.transcript.trim()]
              .filter(Boolean)
              .join(' ');
            setUserTranscript(combined);
            latestTranscriptRef.current = combined;
            setIsTranscribing(false);
            return combined;
          }
        } catch (err: any) {
          setErrorMsg(
            err?.message || 'Could not transcribe audio. You can also type or edit your answer below.'
          );
        } finally {
          setIsTranscribing(false);
        }
      }
    } else if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    return latestTranscriptRef.current;
  };

  const toggleSpeechRecognition = async () => {
    if (isListening) {
      await stopSpeechRecognition();
      return;
    }

    setErrorMsg(null);
    speechProducedTextRef.current = false;
    baseTranscriptRef.current = userTranscript;
    audioChunksRef.current = [];

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg(
        'Microphone access is not available in this browser context. Please type your response below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType =
        typeof MediaRecorder !== 'undefined' &&
        MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : typeof MediaRecorder !== 'undefined' &&
            MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsListening(true);
      setIsTimerRunning(true);

      // Also start browser SpeechRecognition in parallel for live interim preview when supported
      const SpeechRecognition =
        (window as any).SpeechRecognition ||
        (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.lang = 'en-US';
          recognition.interimResults = true;
          recognition.continuous = true;

          recognition.onresult = (event: any) => {
            let liveSpeech = '';
            for (let i = 0; i < event.results.length; i++) {
              liveSpeech += event.results[i][0].transcript + ' ';
            }
            const cleanLive = liveSpeech.trim();
            if (cleanLive) {
              speechProducedTextRef.current = true;
              const combined = [baseTranscriptRef.current.trim(), cleanLive]
                .filter(Boolean)
                .join(' ');
              setUserTranscript(combined);
              latestTranscriptRef.current = combined;
            }
          };

          recognition.onerror = () => {
            // Keep MediaRecorder active even if Web Speech API fails inside iframe
          };

          recognitionRef.current = recognition;
          recognition.start();
        } catch {
          // MediaRecorder handles transcription on stop
        }
      }
    } catch (err: any) {
      setIsListening(false);
      setErrorMsg(
        'Microphone permission was denied or blocked. Allow microphone access in your browser bar or type your response below.'
      );
    }
  };

  const handleSpeakPrompt = () => {
    if (!('speechSynthesis' in window) || !activeQuestion) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(
      `Candidate, ${activeQuestion.question}`
    );
    utterance.rate = 0.98;
    window.speechSynthesis.speak(utterance);
    setIsTimerRunning(true);
  };

  const handleNextQuestion = async () => {
    await stopSpeechRecognition();
    setEvaluation(null);
    setUserTranscript('');
    latestTranscriptRef.current = '';
    setTimeLeft(60);
    setIsTimerRunning(true);
    setErrorMsg(null);
    setCurrentCardIndex((prev) => (prev + 1) % Math.max(1, pool.length));
  };

  const handleInsertSalutation = () => {
    const prefix =
      panelRole === 'Command Sergeant Major'
        ? `Sergeant Major, according to ${activeQuestion?.regCode || 'Army regulations'}, `
        : `First Sergeant, according to ${activeQuestion?.regCode || 'Army regulations'}, `;
    if (!userTranscript.startsWith(prefix)) {
      const updated = prefix + userTranscript;
      setUserTranscript(updated);
      latestTranscriptRef.current = updated;
    }
    setIsTimerRunning(true);
  };

  const handleSubmitForEvaluation = async () => {
    if (!activeQuestion) return;

    let finalResponseText = userTranscript;
    if (isListening) {
      finalResponseText = await stopSpeechRecognition();
    }

    if (!finalResponseText.trim()) {
      setErrorMsg('Please enter or dictate your spoken response before requesting CSM evaluation.');
      return;
    }

    setIsTimerRunning(false);
    setIsEvaluating(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/ai/evaluate-oral', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: activeQuestion.question,
          expectedAnswer: activeQuestion.spokenAnswer,
          citation: activeQuestion.citation,
          panelRole,
          userResponse: finalResponseText,
          boardTrack: activeTrack,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to evaluate oral response.');
      }

      setEvaluation(data);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Error evaluating oral response.');
    } finally {
      setIsEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Command Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#121814] border border-[#26312A] rounded-lg p-5">
        <div>
          <p className="text-xs font-mono text-[#D4AF37] tracking-wider">
            ORAL BOARD SIMULATOR · TIMED CADENCE & MILITARY BEARING GRADING
          </p>
          <h1 className="text-2xl font-display font-bold text-[#F1F5F2] mt-0.5">
            Mock Board Room (CSM & First Sergeant Panel)
          </h1>
        </div>

        <div className="w-full lg:w-auto flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
          {/* Board Member Persona Selector */}
          <div className="grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-[#0B0F0C] border border-[#26312A] rounded-md">
            <button
              type="button"
              onClick={() => setPanelRole('Command Sergeant Major')}
              className={`px-3 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap text-center ${
                panelRole === 'Command Sergeant Major'
                  ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                  : 'text-[#94A398] hover:text-[#F1F5F2]'
              }`}
            >
              President: CSM
            </button>
            <button
              type="button"
              onClick={() => setPanelRole('First Sergeant')}
              className={`px-3 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap text-center ${
                panelRole === 'First Sergeant'
                  ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                  : 'text-[#94A398] hover:text-[#F1F5F2]'
              }`}
            >
              Panel Member: 1SG
            </button>
          </div>

          <select
            value={selectedRegId}
            onChange={(e) => {
              setSelectedRegId(e.target.value);
              setCurrentCardIndex(0);
              setEvaluation(null);
            }}
            className="w-full sm:w-auto px-3 py-2 text-xs bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37] truncate"
          >
            <option value="all">All MOI Subjects ({flashcards.length} Prompts)</option>
            {regulations.map((reg) => (
              <option key={reg.id} value={reg.id}>
                {reg.code} — {reg.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleNextQuestion}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#18201B] hover:bg-[#222D26] border border-[#38473D] text-[#F1F5F2] rounded-md transition-colors whitespace-nowrap"
          >
            <span>Next Board Question</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-[#DC2626]/15 border border-[#DC2626]/40 rounded-md text-xs text-[#FCA5A5]">
          {errorMsg}
        </div>
      )}

      {/* Two-Column Split: Left 7 Cols Board Table Prompt & Response / Right 5 Cols AI CSM Evaluation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Board Podium Stage */}
        <div className="lg:col-span-7 bg-[#121814] border border-[#26312A] rounded-lg p-6 space-y-6">
          {/* Timer and Board Member Header */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#26312A]">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#94A398]">
              <span className="text-[#D4AF37] font-semibold">
                {panelRole.toUpperCase()} PROMPT
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeQuestion?.citation}</span>
              <span aria-hidden="true">·</span>
              <span>{activeQuestion?.category}</span>
            </div>

            {/* Hardware-style Tabular Countdown Timer */}
            <div className="flex items-center gap-2">
              <div
                className={`px-3 py-1 rounded-md border font-mono text-sm font-semibold tabular-nums ${
                  timeLeft <= 15
                    ? 'bg-[#DC2626]/20 border-[#DC2626] text-[#FCA5A5]'
                    : 'bg-[#0B0F0C] border-[#26312A] text-[#D4AF37]'
                }`}
              >
                00:{String(timeLeft).padStart(2, '0')}
              </div>
              <button
                type="button"
                onClick={() => setIsTimerRunning((prev) => !prev)}
                className="p-1.5 bg-[#0B0F0C] hover:bg-[#18201B] border border-[#26312A] text-[#94A398] hover:text-[#F1F5F2] rounded-md"
                title="Start / Pause 60s Board Response Timer"
              >
                <Play className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimeLeft(60);
                  setIsTimerRunning(false);
                }}
                className="p-1.5 bg-[#0B0F0C] hover:bg-[#18201B] border border-[#26312A] text-[#94A398] hover:text-[#F1F5F2] rounded-md"
                title="Reset Timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Board Question Prompt */}
          <div className="p-5 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-[#94A398]">
                QUESTION {currentCardIndex + 1} OF {pool.length}:
              </span>
              <button
                type="button"
                onClick={handleSpeakPrompt}
                className="flex items-center gap-1.5 text-xs font-mono text-[#D4AF37] hover:underline"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Hear Question Spoken Aloud</span>
              </button>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#F1F5F2] leading-snug">
              “Candidate, {activeQuestion?.question}”
            </h2>
          </div>

          {/* Candidate Oral Transcript Input */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <label className="text-xs font-mono text-[#94A398]">
                YOUR ORAL RESPONSE (VOICE DICTATION OR KEYBOARD CADENCE)
              </label>
              <div className="grid grid-cols-2 sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleInsertSalutation}
                  className="px-2.5 py-1.5 text-xs font-mono bg-[#0B0F0C] hover:bg-[#18201B] border border-[#26312A] text-[#D4AF37] rounded-xs transition-colors truncate text-center"
                >
                  + “{panelRole === 'Command Sergeant Major' ? 'Sergeant Major,' : 'First Sergeant,'}”
                </button>
                <button
                  type="button"
                  onClick={toggleSpeechRecognition}
                  disabled={isTranscribing}
                  className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xs border transition-colors whitespace-nowrap ${
                    isListening
                      ? 'bg-[#DC2626] border-[#DC2626] text-white animate-pulse'
                      : isTranscribing
                      ? 'bg-[#D97706] border-[#D97706] text-[#0B0F0C]'
                      : 'bg-[#18201B] border-[#38473D] text-[#F1F5F2] hover:bg-[#222D26]'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-3.5 h-3.5 shrink-0" />
                      <span>Stop & Transcribe</span>
                    </>
                  ) : isTranscribing ? (
                    <>
                      <Mic className="w-3.5 h-3.5 shrink-0" />
                      <span>Transcribing...</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span>Dictate Answer</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <textarea
              rows={5}
              value={userTranscript}
              onChange={(e) => {
                setUserTranscript(e.target.value);
                if (!isTimerRunning && timeLeft === 60) {
                  setIsTimerRunning(true);
                }
              }}
              placeholder={
                isListening
                  ? 'Listening... Speak your board response now, then click "Stop & Transcribe" or "Submit Response to Board Panel".'
                  : isTranscribing
                  ? 'Transcribing your recorded spoken response...'
                  : `Example: "${
                      panelRole === 'Command Sergeant Major'
                        ? 'Sergeant Major'
                        : 'First Sergeant'
                    }, according to ${
                      activeQuestion?.citation || 'Army doctrine'
                    }, ..."`
              }
              className="w-full p-4 text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37] leading-relaxed"
            />

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  setUserTranscript(activeQuestion?.spokenAnswer || '')
                }
                className="text-xs font-mono text-[#94A398] hover:text-[#D4AF37] transition-colors text-left"
              >
                Load Model Doctrinal Response to Practice
              </button>

              <button
                type="button"
                onClick={handleSubmitForEvaluation}
                disabled={
                  isEvaluating ||
                  isTranscribing ||
                  (!userTranscript.trim() && !isListening)
                }
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
              >
                <span>
                  {isTranscribing
                    ? 'Transcribing Audio...'
                    : isEvaluating
                    ? `${panelRole} Grading Response...`
                    : isListening
                    ? 'Stop Mic & Submit Response to Board Panel'
                    : 'Submit Response to Board Panel'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Zone: AI CSM Grading & Bearing Feedback */}
        <div className="lg:col-span-5 bg-[#121814] border border-[#26312A] rounded-lg p-6 space-y-5">
          <div className="pb-4 border-b border-[#26312A]">
            <p className="text-xs font-mono text-[#D4AF37]">
              BOARD PANEL SCORECARD & CRITIQUE
            </p>
            <h3 className="text-xl font-display font-bold text-[#F1F5F2] mt-1">
              Bearing, Framing & Doctrinal Accuracy
            </h3>
          </div>

          {evaluation ? (
            <div className="space-y-4">
              {/* Top Score Strip */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-[#0B0F0C] border border-[#26312A] rounded-md">
                  <p className="text-[11px] font-mono text-[#94A398]">
                    OVERALL
                  </p>
                  <p className="text-2xl font-display font-bold text-[#F1F5F2] tabular-nums mt-0.5">
                    {evaluation.score}%
                  </p>
                  <p
                    className={`text-xs font-mono font-semibold mt-0.5 ${
                      evaluation.status === 'GO'
                        ? 'text-[#86EFAC]'
                        : evaluation.status === 'MARGINAL'
                        ? 'text-[#FDE68A]'
                        : 'text-[#FCA5A5]'
                    }`}
                  >
                    {evaluation.status === 'GO'
                      ? '● BOARD GO'
                      : evaluation.status === 'MARGINAL'
                      ? '▲ MARGINAL'
                      : '■ NO-GO'}
                  </p>
                </div>

                <div className="p-3 bg-[#0B0F0C] border border-[#26312A] rounded-md">
                  <p className="text-[11px] font-mono text-[#94A398]">
                    BEARING & CADENCE
                  </p>
                  <p className="text-2xl font-display font-bold text-[#D4AF37] tabular-nums mt-0.5">
                    {evaluation.bearingScore}%
                  </p>
                  <p className="text-[11px] font-mono text-[#94A398] mt-0.5">
                    Address & Framing
                  </p>
                </div>

                <div className="p-3 bg-[#0B0F0C] border border-[#26312A] rounded-md">
                  <p className="text-[11px] font-mono text-[#94A398]">
                    DOCTRINE
                  </p>
                  <p className="text-2xl font-display font-bold text-[#F1F5F2] tabular-nums mt-0.5">
                    {evaluation.accuracyScore}%
                  </p>
                  <p className="text-[11px] font-mono text-[#94A398] mt-0.5">
                    Citation Fidelity
                  </p>
                </div>
              </div>

              {/* Bearing Critique */}
              <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-2 text-xs">
                <p className="font-mono text-[#D4AF37] font-semibold">
                  01. MILITARY BEARING & ETIQUETTE CRITIQUE
                </p>
                <p className="text-[#F1F5F2] leading-relaxed">
                  {evaluation.bearingFeedback}
                </p>
              </div>

              {/* Doctrinal Critique */}
              <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-2 text-xs">
                <p className="font-mono text-[#D4AF37] font-semibold">
                  02. DOCTRINAL ACCURACY ({activeQuestion?.citation})
                </p>
                <p className="text-[#F1F5F2] leading-relaxed">
                  {evaluation.doctrinalFeedback}
                </p>
                {evaluation.missingKeyPoints.length > 0 && (
                  <div className="pt-2 border-t border-[#26312A]">
                    <p className="font-mono text-[#D97706] mb-1">
                      MISSED DOCTRINAL ELEMENTS:
                    </p>
                    <ul className="list-disc list-inside text-[#94A398] space-y-1">
                      {evaluation.missingKeyPoints.map((pt, i) => (
                        <li key={i}>{pt}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Recommended Verbatim Spoken Response */}
              <div className="p-4 bg-[#18201B] border border-[#D4AF37]/40 rounded-md space-y-2 text-xs">
                <p className="font-mono text-[#D4AF37] font-semibold">
                  03. RECOMMENDED BOARD-WINNING RESPONSE
                </p>
                <p className="text-[#F1F5F2] italic leading-relaxed">
                  “{evaluation.improvedSpokenResponse}”
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 text-xs text-[#94A398]">
              <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-2">
                <p className="font-mono text-[#F1F5F2] font-semibold">
                  HOW THE BOARD PANEL GRADES YOUR RESPONSE:
                </p>
                <ul className="space-y-2 leading-relaxed">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>
                      <strong>Proper Address:</strong> Always begin and end by addressing the questioning member (e.g., “Sergeant Major, ...” or “First Sergeant, ...”).
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>
                      <strong>Doctrinal Citation:</strong> Reference the governing publication (e.g., “According to ADP 6-22, Paragraph 1-79...”) to separate yourself from peers.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                    <span>
                      <strong>Zero Guessing:</strong> Never use filler words (“um, I think maybe”). Speak with crisp, decisive confidence.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
