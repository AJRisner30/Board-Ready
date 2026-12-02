import React, { useState, useEffect } from 'react';
import {
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import {
  BoardFlashcard,
  RegulationDoc,
  MasteryStatus,
  BoardTrack,
} from '../types';

interface FlashcardDeckViewProps {
  flashcards: BoardFlashcard[];
  regulations: RegulationDoc[];
  selectedRegFilter: string;
  onSelectRegFilter: (regId: string) => void;
  activeTrack: BoardTrack;
  onUpdateMastery: (cardId: string, status: MasteryStatus) => void;
  onAddGeneratedCards: (newCards: BoardFlashcard[]) => void;
}

export const FlashcardDeckView: React.FC<FlashcardDeckViewProps> = ({
  flashcards,
  regulations,
  selectedRegFilter,
  onSelectRegFilter,
  activeTrack,
  onUpdateMastery,
  onAddGeneratedCards,
}) => {
  const [masteryFilter, setMasteryFilter] = useState<'all' | MasteryStatus>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [addressRank, setAddressRank] = useState<'Sergeant Major' | 'First Sergeant'>(
    'Sergeant Major'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const filteredCards = flashcards.filter((card) => {
    const matchesReg =
      selectedRegFilter === 'all' || card.regulationId === selectedRegFilter;
    const matchesTrack =
      activeTrack === 'both' ||
      card.boardTrack === 'both' ||
      card.boardTrack === activeTrack;
    const matchesMastery =
      masteryFilter === 'all' || card.mastery === masteryFilter;
    return matchesReg && matchesTrack && matchesMastery;
  });

  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [selectedRegFilter, activeTrack, masteryFilter]);

  const currentCard = filteredCards[currentIndex] || null;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (filteredCards.length > 0) {
          setIsFlipped(false);
          setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
        }
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (filteredCards.length > 0) {
          setIsFlipped(false);
          setCurrentIndex(
            (prev) => (prev - 1 + filteredCards.length) % filteredCards.length
          );
        }
      } else if (currentCard && e.key === '1') {
        onUpdateMastery(currentCard.id, 'review');
      } else if (currentCard && e.key === '2') {
        onUpdateMastery(currentCard.id, 'familiar');
      } else if (currentCard && e.key === '3') {
        onUpdateMastery(currentCard.id, 'ready');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredCards, currentCard, onUpdateMastery]);

  const handleSpeakCard = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.02;
    window.speechSynthesis.speak(utterance);
  };

  const formatSpokenCadence = (rawAnswer: string) => {
    const cleaned = rawAnswer.replace(
      /^(Command Sergeant Major|Sergeant Major|First Sergeant),\s*/i,
      ''
    );
    return `${addressRank}, ${cleaned}`;
  };

  const handleGenerateMoreCards = async () => {
    const targetReg =
      regulations.find((r) => r.id === selectedRegFilter) ||
      regulations.find((r) => r.id === currentCard?.regulationId) ||
      regulations[0];

    if (!targetReg) return;

    setIsGenerating(true);
    setGenError(null);

    try {
      const response = await fetch('/api/ai/extract-regulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          regCode: targetReg.code,
          title: targetReg.title,
          category: targetReg.category,
          boardTrack: activeTrack,
          contentText: targetReg.contentExcerpt,
          cardCount: 8,
          examCount: 4,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to generate AI flashcards.');
      }

      const newCards: BoardFlashcard[] = (data.flashcards || []).map(
        (fc: any, idx: number) => ({
          id: `fc-gen-${Date.now()}-${idx}`,
          regulationId: targetReg.id,
          regCode: targetReg.code,
          citation: fc.citation || `${targetReg.code} · Extracted`,
          category: targetReg.category,
          boardTrack: activeTrack,
          difficulty: fc.difficulty || 'NCO Level',
          question: fc.question,
          spokenAnswer: fc.spokenAnswer,
          keyPoints: Array.isArray(fc.keyPoints) ? fc.keyPoints : [],
          mastery: 'unseen',
        })
      );

      onAddGeneratedCards(newCards);
    } catch (err: any) {
      setGenError(err?.message || 'Error generating new cards.');
    } finally {
      setIsGenerating(false);
    }
  };

  const countByMastery = (status: MasteryStatus) =>
    flashcards.filter((c) => c.mastery === status).length;

  return (
    <div className="space-y-6">
      {/* Filter & Controls Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#121814] border border-[#26312A] rounded-lg p-5">
        <div>
          <p className="text-xs font-mono text-[#D4AF37] tracking-wider">
            SPOKEN BOARD RESPONSE DRILL · VERBATIM CITATIONS
          </p>
          <h1 className="text-2xl font-display font-bold text-[#F1F5F2] mt-0.5">
            Doctrinal Q&A Flashcard Deck
          </h1>
        </div>

        <div className="w-full lg:w-auto flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
          {/* Regulation Selector */}
          <select
            value={selectedRegFilter}
            onChange={(e) => onSelectRegFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 text-xs bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37] truncate"
          >
            <option value="all">All Loaded Regulations ({flashcards.length})</option>
            {regulations.map((reg) => (
              <option key={reg.id} value={reg.id}>
                {reg.code} — {reg.title}
              </option>
            ))}
          </select>

          {/* Mastery Segmented Filter */}
          <div className="w-full sm:w-auto flex flex-wrap items-center gap-1 p-1 bg-[#0B0F0C] border border-[#26312A] rounded-md">
            {(['all', 'unseen', 'review', 'familiar', 'ready'] as const).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setMasteryFilter(status)}
                  className={`flex-1 sm:flex-initial px-2.5 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap text-center ${
                    masteryFilter === status
                      ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                      : 'text-[#94A398] hover:text-[#F1F5F2]'
                  }`}
                >
                  {status === 'all'
                    ? 'All Cards'
                    : status === 'ready'
                    ? 'Board Ready'
                    : status === 'review'
                    ? 'Needs Review'
                    : status === 'familiar'
                    ? 'Familiar'
                    : 'Unseen'}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            onClick={handleGenerateMoreCards}
            disabled={isGenerating}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#18201B] hover:bg-[#222D26] border border-[#D4AF37]/50 text-[#D4AF37] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
          >
            <span>{isGenerating ? 'Extracting 8 Cards...' : 'Pull 8 More Cards'}</span>
          </button>
        </div>
      </div>

      {genError && (
        <div className="p-3 bg-[#DC2626]/15 border border-[#DC2626]/40 rounded-md text-xs text-[#FCA5A5]">
          {genError}
        </div>
      )}

      {/* Two-Column Split: Left 7 Cols Interactive Card Stage / Right 5 Cols Cadence & Mastery Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Interactive Flashcard Stage */}
        <div className="lg:col-span-7 space-y-4">
          {currentCard ? (
            <>
              <div
                onClick={() => setIsFlipped((prev) => !prev)}
                className="cursor-pointer min-h-[380px] flex flex-col justify-between bg-[#121814] hover:border-[#38473D] border border-[#26312A] rounded-lg p-7 transition-all select-none"
              >
                {/* Top Card Header Metadata (Clean unboxed text with · separators) */}
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#26312A]">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#94A398]">
                    <span className="text-[#D4AF37] font-semibold">
                      {currentCard.citation}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{currentCard.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{currentCard.difficulty}</span>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSpeakCard(
                          isFlipped
                            ? formatSpokenCadence(currentCard.spokenAnswer)
                            : currentCard.question
                        );
                      }}
                      className="p-1.5 text-[#94A398] hover:text-[#D4AF37] rounded-md transition-colors"
                      title="Listen to question or spoken board response"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono text-[#94A398] tabular-nums">
                      Card {currentIndex + 1} of {filteredCards.length}
                    </span>
                  </div>
                </div>

                {/* Center Prompt or Spoken Board Response */}
                <div className="my-auto py-8">
                  <p className="text-xs font-mono tracking-wider text-[#94A398] mb-3">
                    {isFlipped
                      ? `OFFICIAL SPOKEN BOARD RESPONSE (ADDRESSING ${addressRank.toUpperCase()}):`
                      : 'BOARD MEMBER QUESTION:'}
                  </p>

                  {!isFlipped ? (
                    <h2 className="text-2xl sm:text-3xl font-display font-bold text-[#F1F5F2] leading-snug text-balance">
                      “{currentCard.question}”
                    </h2>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-lg sm:text-xl font-medium text-[#F1F5F2] leading-relaxed">
                        “{formatSpokenCadence(currentCard.spokenAnswer)}”
                      </p>

                      {currentCard.keyPoints.length > 0 && (
                        <div className="pt-4 border-t border-[#26312A]">
                          <p className="text-xs font-mono text-[#D4AF37] mb-2">
                            DOCTRINAL CHECKPOINTS TO HIT:
                          </p>
                          <ul className="space-y-1.5">
                            {currentCard.keyPoints.map((kp, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-2 text-xs text-[#94A398]"
                              >
                                <span className="font-mono text-[#D4AF37]">•</span>
                                <span>{kp}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Bottom Card Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#26312A] text-xs font-mono text-[#94A398]">
                  <span className="flex items-center gap-1.5 text-[#D4AF37]">
                    <RotateCw className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isFlipped
                        ? 'Tap card or [Space] for Question'
                        : 'Tap card or [Space] for Spoken Answer'}
                    </span>
                  </span>
                  <span>
                    Status:{' '}
                    {currentCard.mastery === 'ready'
                      ? '● BOARD READY (GO)'
                      : currentCard.mastery === 'familiar'
                      ? '▲ FAMILIAR'
                      : currentCard.mastery === 'review'
                      ? '■ NEEDS REVIEW'
                      : '○ UNSEEN'}
                  </span>
                </div>
              </div>

              {/* Navigation & Mastery Rating Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#121814] border border-[#26312A] rounded-lg p-4">
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFlipped(false);
                      setCurrentIndex(
                        (prev) =>
                          (prev - 1 + filteredCards.length) % filteredCards.length
                      );
                    }}
                    className="flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-medium bg-[#0B0F0C] hover:bg-[#18201B] border border-[#26312A] text-[#F1F5F2] rounded-md transition-colors whitespace-nowrap"
                  >
                    <ChevronLeft className="w-4 h-4 shrink-0" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFlipped(false);
                      setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
                    }}
                    className="flex items-center justify-center gap-1 px-3 py-2.5 text-xs font-medium bg-[#0B0F0C] hover:bg-[#18201B] border border-[#26312A] text-[#F1F5F2] rounded-md transition-colors whitespace-nowrap"
                  >
                    <span>Next Card</span>
                    <ChevronRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>

                {/* Mastery Assessment Buttons (Responsive 3-col grid on mobile, flex on desktop) */}
                <div className="grid grid-cols-3 sm:flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateMastery(currentCard.id, 'review')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      currentCard.mastery === 'review'
                        ? 'bg-[#DC2626]/20 border-[#DC2626] text-[#FCA5A5]'
                        : 'bg-[#0B0F0C] border-[#26312A] text-[#94A398] hover:text-[#F1F5F2]'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 text-[#DC2626] shrink-0" />
                    <span className="truncate">Review</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateMastery(currentCard.id, 'familiar')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      currentCard.mastery === 'familiar'
                        ? 'bg-[#D97706]/20 border-[#D97706] text-[#FDE68A]'
                        : 'bg-[#0B0F0C] border-[#26312A] text-[#94A398] hover:text-[#F1F5F2]'
                    }`}
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                    <span className="truncate">Familiar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateMastery(currentCard.id, 'ready')}
                    className={`flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-2.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap ${
                      currentCard.mastery === 'ready'
                        ? 'bg-[#16A34A]/20 border-[#16A34A] text-[#86EFAC]'
                        : 'bg-[#0B0F0C] border-[#26312A] text-[#94A398] hover:text-[#F1F5F2]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                    <span className="truncate">Board Ready</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-[#121814] border border-[#26312A] rounded-lg p-12 text-center space-y-4">
              <p className="text-lg font-display font-bold text-[#F1F5F2]">
                No Flashcards Match Current Filter
              </p>
              <p className="text-xs text-[#94A398] max-w-md mx-auto">
                Reset the mastery filter to "All Cards" or click "Generate 5 AI Cards" to extract additional questions from your loaded regulations.
              </p>
              <button
                type="button"
                onClick={() => {
                  setMasteryFilter('all');
                  onSelectRegFilter('all');
                }}
                className="px-4 py-2 text-xs font-semibold bg-[#D4AF37] text-[#0B0F0C] rounded-md"
              >
                Show All Flashcards
              </button>
            </div>
          )}
        </div>

        {/* Right Zone: Board Cadence & Deck Readiness Inspector */}
        <div className="lg:col-span-5 bg-[#121814] border border-[#26312A] rounded-lg p-6 space-y-6">
          <div className="pb-4 border-b border-[#26312A]">
            <p className="text-xs font-mono text-[#D4AF37]">
              VERBAL CADENCE & DECK TELEMETRY
            </p>
            <h3 className="text-xl font-display font-bold text-[#F1F5F2] mt-1">
              Board Room Response Protocol
            </h3>
          </div>

          {/* Addressing Toggle */}
          <div>
            <label className="block text-xs font-mono text-[#94A398] mb-2">
              BOARD MEMBER SALUTATION PREFIX
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-[#0B0F0C] border border-[#26312A] rounded-md">
              <button
                type="button"
                onClick={() => setAddressRank('Sergeant Major')}
                className={`py-2 text-xs font-medium rounded-xs transition-colors ${
                  addressRank === 'Sergeant Major'
                    ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                    : 'text-[#94A398] hover:text-[#F1F5F2]'
                }`}
              >
                “Sergeant Major, ...”
              </button>
              <button
                type="button"
                onClick={() => setAddressRank('First Sergeant')}
                className={`py-2 text-xs font-medium rounded-xs transition-colors ${
                  addressRank === 'First Sergeant'
                    ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                    : 'text-[#94A398] hover:text-[#F1F5F2]'
                }`}
              >
                “First Sergeant, ...”
              </button>
            </div>
          </div>

          {/* Deck Mastery Breakdown Table */}
          <div>
            <h4 className="text-xs font-mono text-[#94A398] mb-3">
              DECK MASTERY BREAKDOWN ({flashcards.length} TOTAL)
            </h4>
            <div className="space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between p-2.5 bg-[#0B0F0C] border border-[#26312A] rounded-md">
                <span className="text-[#86EFAC]">● Board Ready (GO)</span>
                <span className="tabular-nums font-semibold text-[#F1F5F2]">
                  {countByMastery('ready')} cards
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-[#0B0F0C] border border-[#26312A] rounded-md">
                <span className="text-[#FDE68A]">▲ Familiar (Refining Cadence)</span>
                <span className="tabular-nums font-semibold text-[#F1F5F2]">
                  {countByMastery('familiar')} cards
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-[#0B0F0C] border border-[#26312A] rounded-md">
                <span className="text-[#FCA5A5]">■ Needs Review (Deficiency)</span>
                <span className="tabular-nums font-semibold text-[#F1F5F2]">
                  {countByMastery('review')} cards
                </span>
              </div>
              <div className="flex items-center justify-between p-2.5 bg-[#0B0F0C] border border-[#26312A] rounded-md">
                <span className="text-[#94A398]">○ Unseen / New Extraction</span>
                <span className="tabular-nums font-semibold text-[#F1F5F2]">
                  {countByMastery('unseen')} cards
                </span>
              </div>
            </div>
          </div>

          {/* Quick Jump Queue */}
          <div>
            <h4 className="text-xs font-mono text-[#94A398] mb-2">
              ACTIVE QUEUE ({filteredCards.length} CARDS)
            </h4>
            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {filteredCards.map((card, idx) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setIsFlipped(false);
                  }}
                  className={`w-full text-left p-2.5 rounded-md border text-xs transition-colors flex items-center justify-between gap-2 ${
                    idx === currentIndex
                      ? 'bg-[#18201B] border-[#D4AF37] text-[#F1F5F2]'
                      : 'bg-[#0B0F0C] border-[#26312A] text-[#94A398] hover:text-[#F1F5F2]'
                  }`}
                >
                  <span className="truncate">
                    <span className="font-mono text-[#D4AF37] mr-2 tabular-nums">
                      {idx + 1}.
                    </span>
                    {card.question}
                  </span>
                  <span className="font-mono text-[11px] shrink-0 text-[#94A398]">
                    {card.regCode}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
