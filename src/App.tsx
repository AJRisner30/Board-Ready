/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Upload } from 'lucide-react';
import {
  BoardTrack,
  RegulationDoc,
  BoardFlashcard,
  ExamQuestion,
  ViewMode,
  MasteryStatus,
  ExamAARRecord,
} from './types';
import {
  PRESET_REGULATIONS,
  INITIAL_FLASHCARDS,
  INITIAL_EXAM_QUESTIONS,
} from './data/presetDoctrine';
import { RegulationLibraryView } from './components/RegulationLibraryView';
import { FlashcardDeckView } from './components/FlashcardDeckView';
import { PracticeExamView } from './components/PracticeExamView';
import { MockBoardView } from './components/MockBoardView';
import { CreedsDrillView } from './components/CreedsDrillView';
import { UploadRegulationModal } from './components/UploadRegulationModal';
import {
  PWAInstallButton,
  AndroidPWABuilderModal,
  OfflineIndicator,
} from './components/PWAInstallButton';

const STORAGE_KEYS = {
  REGS: 'board_ready_regulations_v1',
  CARDS: 'board_ready_flashcards_v1',
  EXAMS: 'board_ready_exams_v1',
  AAR: 'board_ready_aar_v1',
};

export default function App() {
  const [activeView, setActiveView] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const viewParam = params.get('view') as ViewMode | null;
      if (
        viewParam &&
        ['library', 'flashcards', 'exam', 'mock-board', 'creeds'].includes(viewParam)
      ) {
        return viewParam;
      }
    }
    return 'library';
  });
  const [activeTrack, setActiveTrack] = useState<BoardTrack>('both');
  const [selectedRegFilter, setSelectedRegFilter] = useState<string>('all');
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isAndroidModalOpen, setIsAndroidModalOpen] = useState(false);

  const [regulations, setRegulations] = useState<RegulationDoc[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.REGS);
      return saved ? JSON.parse(saved) : PRESET_REGULATIONS;
    } catch {
      return PRESET_REGULATIONS;
    }
  });

  const [flashcards, setFlashcards] = useState<BoardFlashcard[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.CARDS);
      return saved ? JSON.parse(saved) : INITIAL_FLASHCARDS;
    } catch {
      return INITIAL_FLASHCARDS;
    }
  });

  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.EXAMS);
      return saved ? JSON.parse(saved) : INITIAL_EXAM_QUESTIONS;
    } catch {
      return INITIAL_EXAM_QUESTIONS;
    }
  });

  const [aarHistory, setAarHistory] = useState<ExamAARRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.AAR);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.REGS, JSON.stringify(regulations));
    } catch {
      // ignore storage quota errors
    }
  }, [regulations]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(flashcards));
    } catch {
      // ignore
    }
  }, [flashcards]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.EXAMS, JSON.stringify(examQuestions));
    } catch {
      // ignore
    }
  }, [examQuestions]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.AAR, JSON.stringify(aarHistory));
    } catch {
      // ignore
    }
  }, [aarHistory]);

  const handleExtractedRegulation = (
    newReg: RegulationDoc,
    newCards: BoardFlashcard[],
    newExams: ExamQuestion[]
  ) => {
    setRegulations((prev) => [newReg, ...prev]);
    setFlashcards((prev) => [...newCards, ...prev]);
    setExamQuestions((prev) => [...newExams, ...prev]);
    setSelectedRegFilter(newReg.id);
    setActiveView('flashcards');
  };

  const handleBatchExtractedRegulations = (
    newRegs: RegulationDoc[],
    newCards: BoardFlashcard[],
    newExams: ExamQuestion[],
    boardTrack: BoardTrack
  ) => {
    setRegulations((prev) => [...newRegs, ...prev]);
    setFlashcards((prev) => [...newCards, ...prev]);
    setExamQuestions((prev) => [...newExams, ...prev]);
    setActiveTrack(boardTrack);
    setSelectedRegFilter('all');
    setActiveView('library');
  };

  const handleGenerateAdditionalMaterial = (
    _reg: RegulationDoc,
    newCards: BoardFlashcard[],
    newExams: ExamQuestion[]
  ) => {
    setFlashcards((prev) => [...newCards, ...prev]);
    setExamQuestions((prev) => [...newExams, ...prev]);
  };

  const handleUpdateCardMastery = (cardId: string, status: MasteryStatus) => {
    setFlashcards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, mastery: status } : c))
    );
  };

  const handleDeleteRegulation = (regId: string) => {
    setRegulations((prev) => prev.filter((r) => r.id !== regId));
    setFlashcards((prev) => prev.filter((c) => c.regulationId !== regId));
    setExamQuestions((prev) => prev.filter((q) => q.regulationId !== regId));
    if (selectedRegFilter === regId) {
      setSelectedRegFilter('all');
    }
  };

  const navItems: { id: ViewMode; label: string }[] = [
    { id: 'library', label: 'Library' },
    { id: 'flashcards', label: 'Flashcards' },
    { id: 'exam', label: 'Practice Exam' },
    { id: 'mock-board', label: 'Mock Board' },
    { id: 'creeds', label: 'Creeds & Orders' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F0C] text-[#F1F5F2] overflow-x-hidden">
      {/* Strict 3-Zone Top Bar Contract with responsive mobile containment */}
      <header className="flex flex-wrap md:flex-nowrap items-center justify-between gap-3 md:gap-8 px-4 sm:px-6 py-3.5 bg-[#121814] border-b border-[#26312A]">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#library"
          onClick={(e) => {
            e.preventDefault();
            setActiveView('library');
          }}
          className="text-xl font-display font-bold tracking-wider text-[#F1F5F2] whitespace-nowrap shrink-0"
        >
          BOARD READY
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="order-3 md:order-2 w-full md:w-auto flex items-center justify-between sm:justify-start gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-[#94A398] overflow-x-auto pt-2 md:pt-0 border-t md:border-t-0 border-[#26312A]/60">
          {navItems.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                setActiveView(item.id);
              }}
              className={`py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                activeView === item.id
                  ? 'text-[#F1F5F2] border-[#D4AF37]'
                  : 'border-transparent hover:text-[#F1F5F2]'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: PWA / Android Install & Primary Upload Action */}
        <div className="order-2 md:order-3 flex items-center gap-2 shrink-0">
          <PWAInstallButton onOpenAndroidModal={() => setIsAndroidModalOpen(true)} />
          <button
            type="button"
            onClick={() => setIsUploadModalOpen(true)}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5 shrink-0" />
            <span>Upload MOI / Reg</span>
          </button>
        </div>
      </header>

      {/* Main Content Container (1440px Desktop Presence) */}
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {activeView === 'library' && (
          <RegulationLibraryView
            regulations={regulations}
            flashcards={flashcards}
            examQuestions={examQuestions}
            activeTrack={activeTrack}
            onSelectTrack={setActiveTrack}
            onOpenUpload={() => setIsUploadModalOpen(true)}
            onStudyRegulationFlashcards={(regId) => {
              setSelectedRegFilter(regId);
              setActiveView('flashcards');
            }}
            onStartRegulationExam={(regId) => {
              setSelectedRegFilter(regId);
              setActiveView('exam');
            }}
            onDeleteRegulation={handleDeleteRegulation}
            onGenerateAdditionalMaterial={handleGenerateAdditionalMaterial}
          />
        )}

        {activeView === 'flashcards' && (
          <FlashcardDeckView
            flashcards={flashcards}
            regulations={regulations}
            selectedRegFilter={selectedRegFilter}
            onSelectRegFilter={setSelectedRegFilter}
            activeTrack={activeTrack}
            onUpdateMastery={handleUpdateCardMastery}
            onAddGeneratedCards={(newCards) =>
              setFlashcards((prev) => [...newCards, ...prev])
            }
          />
        )}

        {activeView === 'exam' && (
          <PracticeExamView
            examQuestions={examQuestions}
            regulations={regulations}
            selectedRegFilter={selectedRegFilter}
            onSelectRegFilter={setSelectedRegFilter}
            activeTrack={activeTrack}
            aarHistory={aarHistory}
            onRecordAAR={(rec) => setAarHistory((prev) => [rec, ...prev])}
            onAddGeneratedExamQuestions={(newQs) =>
              setExamQuestions((prev) => [...newQs, ...prev])
            }
          />
        )}

        {activeView === 'mock-board' && (
          <MockBoardView
            flashcards={flashcards}
            regulations={regulations}
            activeTrack={activeTrack}
          />
        )}

        {activeView === 'creeds' && <CreedsDrillView />}
      </main>

      {/* Clean Quiet Footer */}
      <footer className="px-6 py-5 border-t border-[#26312A] bg-[#0B0F0C] text-xs text-[#94A398]">
        <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>
            BOARD READY · U.S. Army Promotion & Soldier of the Month Doctrinal Study System
          </span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setIsAndroidModalOpen(true)}
              className="text-[#D4AF37] hover:underline transition-colors"
            >
              Android APK / PWABuilder Packaging
            </button>
            <button
              type="button"
              onClick={() => {
                localStorage.removeItem(STORAGE_KEYS.REGS);
                localStorage.removeItem(STORAGE_KEYS.CARDS);
                localStorage.removeItem(STORAGE_KEYS.EXAMS);
                localStorage.removeItem(STORAGE_KEYS.AAR);
                setRegulations(PRESET_REGULATIONS);
                setFlashcards(INITIAL_FLASHCARDS);
                setExamQuestions(INITIAL_EXAM_QUESTIONS);
                setAarHistory([]);
                setSelectedRegFilter('all');
              }}
              className="text-[#94A398] hover:text-[#D4AF37] transition-colors"
            >
              Reset Doctrinal Database to Factory Presets
            </button>
          </div>
        </div>
      </footer>

      {/* Offline Banner */}
      <OfflineIndicator />

      {/* Android APK / PWABuilder Modal */}
      <AndroidPWABuilderModal
        isOpen={isAndroidModalOpen}
        onClose={() => setIsAndroidModalOpen(false)}
      />

      {/* Upload & MOI Extraction Modal */}
      <UploadRegulationModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onExtracted={handleExtractedRegulation}
        onBatchExtracted={handleBatchExtractedRegulations}
        existingRegulations={regulations}
        defaultTrack={activeTrack}
      />
    </div>
  );
}
