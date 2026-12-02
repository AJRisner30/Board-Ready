import React, { useState } from 'react';
import { BookOpen, Upload, ArrowRight, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import { RegulationDoc, BoardFlashcard, ExamQuestion, BoardTrack } from '../types';

interface RegulationLibraryViewProps {
  regulations: RegulationDoc[];
  flashcards: BoardFlashcard[];
  examQuestions: ExamQuestion[];
  activeTrack: BoardTrack;
  onSelectTrack: (track: BoardTrack) => void;
  onOpenUpload: () => void;
  onStudyRegulationFlashcards: (regId: string) => void;
  onStartRegulationExam: (regId: string) => void;
  onDeleteRegulation: (regId: string) => void;
  onGenerateAdditionalMaterial: (
    reg: RegulationDoc,
    newCards: BoardFlashcard[],
    newExams: ExamQuestion[]
  ) => void;
}

export const RegulationLibraryView: React.FC<RegulationLibraryViewProps> = ({
  regulations,
  flashcards,
  examQuestions,
  activeTrack,
  onSelectTrack,
  onOpenUpload,
  onStudyRegulationFlashcards,
  onStartRegulationExam,
  onDeleteRegulation,
  onGenerateAdditionalMaterial,
}) => {
  const [selectedRegId, setSelectedRegId] = useState<string>(regulations[0]?.id || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [generatingRegId, setGeneratingRegId] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const [genSuccess, setGenSuccess] = useState<string | null>(null);

  const filteredRegulations = regulations.filter((reg) => {
    const matchesTrack =
      activeTrack === 'both' || reg.boardTrack === 'both' || reg.boardTrack === activeTrack;
    const matchesSearch =
      !searchQuery.trim() ||
      reg.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reg.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      reg.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTrack && matchesSearch;
  });

  const selectedReg =
    regulations.find((r) => r.id === selectedRegId) || filteredRegulations[0] || regulations[0];

  const handleExtractMoreFromSelected = async (reg: RegulationDoc) => {
    setGeneratingRegId(reg.id);
    setGenError(null);
    setGenSuccess(null);

    try {
      const response = await fetch('/api/ai/extract-regulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          regCode: reg.code,
          title: reg.title,
          category: reg.category,
          boardTrack: activeTrack,
          contentText: reg.contentExcerpt,
          cardCount: 8,
          examCount: 6,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to extract additional questions.');
      }

      const newCards: BoardFlashcard[] = (data.flashcards || []).map((fc: any, idx: number) => ({
        id: `fc-more-${Date.now()}-${idx}`,
        regulationId: reg.id,
        regCode: reg.code,
        citation: fc.citation || `${reg.code} · Extracted`,
        category: reg.category,
        boardTrack: activeTrack,
        difficulty: fc.difficulty || 'NCO Level',
        question: fc.question,
        spokenAnswer: fc.spokenAnswer,
        keyPoints: Array.isArray(fc.keyPoints) ? fc.keyPoints : [],
        mastery: 'unseen',
      }));

      const newExams: ExamQuestion[] = (data.examQuestions || []).map((eq: any, idx: number) => ({
        id: `eq-more-${Date.now()}-${idx}`,
        regulationId: reg.id,
        regCode: reg.code,
        citation: eq.citation || `${reg.code} · Extracted`,
        category: reg.category,
        boardTrack: activeTrack,
        type: eq.type === 'scenario' ? 'scenario' : 'mcq',
        question: eq.question,
        options: Array.isArray(eq.options) ? eq.options : [],
        correctIndex: typeof eq.correctIndex === 'number' ? eq.correctIndex : 0,
        modelAnswer: eq.modelAnswer || '',
        explanation: eq.explanation || '',
      }));

      onGenerateAdditionalMaterial(reg, newCards, newExams);
      setGenSuccess(
        `Added ${newCards.length} new flashcards and ${newExams.length} exam items from ${reg.code}.`
      );
    } catch (err: any) {
      setGenError(err?.message || 'Error generating additional questions.');
    } finally {
      setGeneratingRegId(null);
    }
  };

  const totalReadyCards = flashcards.filter((f) => f.mastery === 'ready').length;
  const readinessPct =
    flashcards.length > 0 ? Math.round((totalReadyCards / flashcards.length) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Hero Banner & Board Track Command Bar */}
      <div className="bg-[#121814] border border-[#26312A] rounded-lg p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="max-w-2xl min-w-0">
            <p className="text-xs font-mono text-[#D4AF37] tracking-wider">
              U.S. ARMY PROMOTION & SOLDIER OF THE MONTH DOCTRINE ENGINE
            </p>
            <h1 className="text-2xl sm:text-4xl font-display font-bold tracking-tight text-[#F1F5F2] mt-1 text-balance">
              Master the MOI Before You Knock on the Board Room Door
            </h1>
            <p className="text-sm text-[#94A398] mt-2 leading-relaxed">
              Upload your unit’s Memorandum of Instruction (MOI) or official Army Regulations (PDF, DOCX, TXT). Our Command Sergeant Major engine scans doctrinal text to pull the exact paragraph definitions, lists, and leadership scenarios most likely to be asked across the table.
            </p>
          </div>

          {/* Board Track Segmented Filter + Primary Upload Action (Strictly contained within mobile & desktop viewports) */}
          <div className="w-full lg:w-auto flex flex-col items-stretch lg:items-end gap-3 min-w-0">
            <div className="w-full sm:w-auto grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-[#0B0F0C] border border-[#26312A] rounded-md">
              <button
                type="button"
                onClick={() => onSelectTrack('both')}
                className={`px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-xs transition-colors text-center truncate ${
                  activeTrack === 'both'
                    ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                    : 'text-[#94A398] hover:text-[#F1F5F2]'
                }`}
              >
                All Boards
              </button>
              <button
                type="button"
                onClick={() => onSelectTrack('promotion')}
                className={`px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-xs transition-colors text-center truncate ${
                  activeTrack === 'promotion'
                    ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                    : 'text-[#94A398] hover:text-[#F1F5F2]'
                }`}
              >
                Promotion (E5/E6)
              </button>
              <button
                type="button"
                onClick={() => onSelectTrack('som')}
                className={`px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-xs transition-colors text-center truncate ${
                  activeTrack === 'som'
                    ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                    : 'text-[#94A398] hover:text-[#F1F5F2]'
                }`}
              >
                Soldier of Month
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenUpload}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] rounded-md transition-colors"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span className="truncate">Upload Entire Board MOI / Regulation</span>
            </button>
          </div>
        </div>

        {/* 4-Column Readiness Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-[#26312A]">
          <div>
            <p className="text-xs font-mono text-[#94A398]">ACTIVE PUBLICATIONS</p>
            <p className="text-2xl font-display font-bold text-[#F1F5F2] tabular-nums mt-0.5">
              {regulations.length} Manuals
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#94A398]">SPOKEN FLASHCARD DECK</p>
            <p className="text-2xl font-display font-bold text-[#F1F5F2] tabular-nums mt-0.5">
              {flashcards.length} Cards
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#94A398]">PRACTICE EXAM BANK</p>
            <p className="text-2xl font-display font-bold text-[#F1F5F2] tabular-nums mt-0.5">
              {examQuestions.length} Items
            </p>
          </div>
          <div>
            <p className="text-xs font-mono text-[#94A398]">BOARD READINESS STATUS</p>
            <p className="text-2xl font-display font-bold text-[#D4AF37] tabular-nums mt-0.5">
              {readinessPct}% Board Ready
            </p>
          </div>
        </div>
      </div>

      {/* Two-Column Split: Left Regulation Directory (7 cols) / Right Doctrinal Inspector (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Publications List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-display font-bold tracking-tight text-[#F1F5F2]">
                01. Loaded Army Regulations & Publications
              </h2>
              <p className="text-xs text-[#94A398]">
                Select any publication to inspect extracted high-yield board facts or generate new AI questions
              </p>
            </div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search AR, ADP, TC, topic..."
              className="px-3 py-1.5 text-xs bg-[#121814] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37] w-full sm:w-56"
            />
          </div>

          <div className="space-y-3">
            {filteredRegulations.map((reg) => {
              const regCardCount = flashcards.filter((f) => f.regulationId === reg.id).length;
              const regReadyCount = flashcards.filter(
                (f) => f.regulationId === reg.id && f.mastery === 'ready'
              ).length;
              const regExamCount = examQuestions.filter((q) => q.regulationId === reg.id).length;
              const isSelected = selectedReg?.id === reg.id;

              return (
                <div
                  key={reg.id}
                  onClick={() => setSelectedRegId(reg.id)}
                  className={`cursor-pointer p-5 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-[#18201B] border-[#D4AF37]'
                      : 'bg-[#121814] border-[#26312A] hover:border-[#38473D]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      {/* Unboxed clean metadata with typographic separators */}
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#94A398]">
                        <span className="font-semibold text-[#D4AF37]">{reg.code}</span>
                        <span aria-hidden="true">·</span>
                        <span>{reg.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{reg.isPreset ? 'Core Doctrine' : 'Custom Upload'}</span>
                      </div>

                      <h3 className="text-lg font-display font-bold text-[#F1F5F2] mt-1">
                        {reg.title}
                      </h3>
                    </div>

                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStudyRegulationFlashcards(reg.id);
                        }}
                        className="flex-1 sm:flex-initial justify-center px-3 py-2 text-xs font-medium bg-[#0B0F0C] hover:bg-[#222D26] border border-[#38473D] text-[#F1F5F2] rounded-md transition-colors whitespace-nowrap"
                      >
                        Drill Cards ({regCardCount})
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStartRegulationExam(reg.id);
                        }}
                        className="flex-1 sm:flex-initial justify-center px-3 py-2 text-xs font-semibold bg-[#D4AF37] hover:bg-[#E5C148] text-[#0B0F0C] rounded-md transition-colors whitespace-nowrap"
                      >
                        Practice Exam
                      </button>
                      {!reg.isPreset && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteRegulation(reg.id);
                          }}
                          className="p-2 text-[#94A398] hover:text-[#DC2626] transition-colors shrink-0"
                          title="Remove uploaded regulation"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Unboxed stats footer */}
                  <div className="flex flex-wrap items-center gap-3 mt-4 pt-3 border-t border-[#26312A] text-xs font-mono text-[#94A398] tabular-nums">
                    <span>
                      Flashcards Mastered: {regReadyCount}/{regCardCount}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Exam Scenarios & MCQs: {regExamCount}</span>
                    <span aria-hidden="true">·</span>
                    <span>Edition: {reg.publishedDate}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Zone: High-Yield Doctrinal Inspector */}
        {selectedReg && (
          <div className="lg:col-span-5 bg-[#121814] border border-[#26312A] rounded-lg p-6 space-y-5 sticky top-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#26312A]">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#D4AF37]">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>DOCTRINAL BRIEFING · {selectedReg.code}</span>
                </div>
                <h3 className="text-xl font-display font-bold text-[#F1F5F2] mt-1">
                  {selectedReg.title}
                </h3>
              </div>
            </div>

            {genError && (
              <div className="flex items-center gap-2 p-3 bg-[#DC2626]/15 border border-[#DC2626]/40 rounded-md text-xs text-[#FCA5A5]">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
                <span>{genError}</span>
              </div>
            )}

            {genSuccess && (
              <div className="flex items-center gap-2 p-3 bg-[#16A34A]/15 border border-[#16A34A]/40 rounded-md text-xs text-[#86EFAC]">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#16A34A]" />
                <span>{genSuccess}</span>
              </div>
            )}

            {/* High-Probability Board Takeaways */}
            <div>
              <h4 className="text-xs font-mono text-[#94A398] tracking-wider mb-3">
                MOST LIKELY ASKED BOARD FACTS ({selectedReg.keyHighlights.length})
              </h4>
              <ul className="space-y-2.5">
                {selectedReg.keyHighlights.map((item, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2.5 text-xs text-[#F1F5F2] leading-relaxed"
                  >
                    <span className="font-mono text-[#D4AF37] font-semibold shrink-0 tabular-nums">
                      0{index + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Source Text Preview */}
            <div>
              <h4 className="text-xs font-mono text-[#94A398] tracking-wider mb-2">
                DOCTRINAL SOURCE EXCERPT
              </h4>
              <div className="max-h-52 overflow-y-auto p-3.5 bg-[#0B0F0C] border border-[#26312A] rounded-md text-xs font-mono text-[#94A398] whitespace-pre-wrap leading-relaxed">
                {selectedReg.contentExcerpt}
              </div>
            </div>

            {/* Synthesis Actions */}
            <div className="pt-3 border-t border-[#26312A] space-y-2.5">
              <button
                type="button"
                onClick={() => handleExtractMoreFromSelected(selectedReg)}
                disabled={generatingRegId === selectedReg.id}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold bg-[#18201B] hover:bg-[#222D26] border border-[#D4AF37]/50 text-[#D4AF37] disabled:opacity-50 rounded-md transition-colors text-center"
              >
                <span>
                  {generatingRegId === selectedReg.id
                    ? `Extracting 8 Cards & 6 Exam Questions from ${selectedReg.code}...`
                    : `Pull 8 More Flashcards & 6 Exam Questions from ${selectedReg.code}`}
                </span>
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onStudyRegulationFlashcards(selectedReg.id)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium bg-[#0B0F0C] hover:bg-[#18201B] border border-[#26312A] text-[#F1F5F2] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Study Flashcards</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => onStartRegulationExam(selectedReg.id)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold bg-[#D4AF37] hover:bg-[#E5C148] text-[#0B0F0C] rounded-md transition-colors whitespace-nowrap"
                >
                  <span>Launch Exam</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
