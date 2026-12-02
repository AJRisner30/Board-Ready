import React, { useState, useRef } from 'react';
import { Upload, X, AlertCircle, CheckCircle2, Check } from 'lucide-react';
import { BoardTrack, RegulationDoc, BoardFlashcard, ExamQuestion } from '../types';
import { parseUploadedFile } from '../utils/fileParser';

interface UploadRegulationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExtracted: (
    newReg: RegulationDoc,
    newFlashcards: BoardFlashcard[],
    newExamQuestions: ExamQuestion[]
  ) => void;
  onBatchExtracted?: (
    newRegs: RegulationDoc[],
    newFlashcards: BoardFlashcard[],
    newExamQuestions: ExamQuestion[],
    boardTrack: BoardTrack
  ) => void;
  existingRegulations: RegulationDoc[];
  defaultTrack: BoardTrack;
}

interface LocatedMOIRegulation {
  code: string;
  title: string;
  category: string;
  moiTopics: string;
  selected: boolean;
}

const SAMPLE_FULL_MOI = `MEMORANDUM FOR SEE DISTRIBUTION
SUBJECT: 2nd Battalion, 14th Infantry Regiment Semi-Centralized Promotion Board (SGT/SSG) and Soldier/NCO of the Quarter Board Memorandum of Instruction (MOI)

1. PURPOSE: This MOI establishes procedures, uniform requirements, and mandatory study subjects for candidates appearing before the Battalion Promotion and Soldier/NCO of the Quarter Boards.
2. BOARD COMPOSITION: President of the Board is the Battalion Command Sergeant Major (CSM). Voting members consist of Company First Sergeants (1SG).
3. UNIFORM & REPORTING: Service Uniform (ASU / AGSU) inspected per AR 670-1. Candidates will report to the President of the Board in accordance with TC 3-21.5 and recite the NCO Creed or Soldier's Creed verbatim.
4. MANDATORY STUDY SUBJECTS & REFERENCES:
   a. Military Leadership & Counseling: ADP 6-22 (Army Leadership Requirements Model, attributes/competencies) and ATP 6-22.1 (The Counseling Process, DA Form 4856, 3 types of developmental counseling).
   b. Enlisted Promotions & Reductions: AR 600-8-19 (Semicentralized promotions to SGT/SSG, promotion point cutoff scores, board composition, Flagging rules).
   c. Military Awards & Decorations: AR 600-8-22 (Order of precedence, ARCOM, AAM, Good Conduct Medal eligibility, COA timelines).
   d. Weapons & M4A1 Rifle Marksmanship: TC 3-22.9 (Rifle and Carbine M4/M16, 4 fundamentals of marksmanship, SPORTS vs immediate action, clearing barrel procedures, weapons conditions).
   e. Tactical Combat Casualty Care (First Aid): TC 4-02.1 (First Aid, MARCH algorithm, Massive Hemorrhage tourniquet placement, Nasopharyngeal Airway, 9-Line MEDEVAC request lines 1-5 urgent vs routine).
   f. Holistic Health & Fitness and ACFT: FM 7-22 (5 H2F domains, 8 principles of training PROVRBSP, 6 ACFT events sequence and minimum standards).`;

const SAMPLE_SINGLE_EXCERPT = `AR 600-8-19: ENLISTED PROMOTIONS AND DEMOTIONS
CHAPTER 3: SEMICENTRALIZED PROMOTIONS (SGT AND SSG)
3-1. Overview: Promotion to SGT and SSG is semicentralized. Removal from a recommended list, or non-recommendation for promotion, is governed by unit commanders and promotion boards.
3-12. Promotion Board Composition:
- The voting members of a promotion board will include a minimum of three voting members and a board president.
- The Board President may be the Command Sergeant Major (CSM) or a senior NCO (SGM or 1SG).
- All voting members will be senior in grade to those being considered for promotion.
- At least one voting member will be of the same gender/minority group as the Soldiers being evaluated when reasonably available.
3-16. Monthly Promotion Point Cutoff Scores:
- Soldiers must complete Distributed Leader Course (DLC) I prior to attending the Basic Leader Course (BLC) for promotion to SGT, and DLC II prior to Advanced Leader Course (ALC) for promotion to SSG.
- Maximum promotion points possible under the semicentralized system is 800 points across Military Training (ACFT & Weapons Qualification), Awards/Decorations, Military Education, and Civilian Education.`;

export const UploadRegulationModal: React.FC<UploadRegulationModalProps> = ({
  isOpen,
  onClose,
  onExtracted,
  onBatchExtracted,
  existingRegulations,
  defaultTrack,
}) => {
  const [ingestMode, setIngestMode] = useState<'full-moi' | 'single-reg'>('full-moi');

  // Full MOI Auto-Locator State
  const [moiText, setMoiText] = useState('');
  const [moiFileName, setMoiFileName] = useState<string | null>(null);
  const [targetBoardSpecific, setTargetBoardSpecific] = useState<string>(
    defaultTrack === 'promotion'
      ? 'SGT / SSG Promotion Board'
      : defaultTrack === 'som'
      ? 'Soldier / NCO of the Month Board'
      : 'Both SGT/SSG Promotion & Soldier/NCO of the Month'
  );
  const [boardTrack, setBoardTrack] = useState<BoardTrack>(defaultTrack);
  const [isScanningMoi, setIsScanningMoi] = useState(false);
  const [detectedBoardName, setDetectedBoardName] = useState<string>('');
  const [specialInstructions, setSpecialInstructions] = useState<string[]>([]);
  const [locatedRegs, setLocatedRegs] = useState<LocatedMOIRegulation[]>([]);
  const [isPullingRegs, setIsPullingRegs] = useState(false);
  const [pullProgressText, setPullProgressText] = useState<string>('');

  // Single Regulation State
  const [regCode, setRegCode] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Command Policy & Promotions');
  const [contentText, setContentText] = useState('');
  const [cardCount, setCardCount] = useState(10);
  const [examCount, setExamCount] = useState(8);
  const [fileName, setFileName] = useState<string | null>(null);

  const [isParsingFile, setIsParsingFile] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const moiFileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const normalizeCode = (code: string) =>
    code.toUpperCase().replace(/\s+/g, ' ').trim();

  const isAlreadyLoaded = (code: string) => {
    const clean = normalizeCode(code);
    return existingRegulations.some((r) => normalizeCode(r.code) === clean);
  };

  // Handle Full MOI file upload
  const handleMoiFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setIsParsingFile(true);
    setMoiFileName(file.name);

    try {
      const extractedText = await parseUploadedFile(file);
      if (!extractedText || extractedText.length < 20) {
        throw new Error(
          'Could not extract readable text from this MOI file. Please paste the MOI text below.'
        );
      }
      setMoiText(extractedText);
      setLocatedRegs([]);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error parsing uploaded MOI document.');
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleLoadSampleMoi = () => {
    setMoiText(SAMPLE_FULL_MOI);
    setMoiFileName('2-14_IN_Battalion_Board_MOI.pdf');
    setLocatedRegs([]);
    setErrorMessage(null);
  };

  // Step 1: Scan MOI to locate all referenced regulations
  const handleScanMoi = async () => {
    if (!moiText || moiText.trim().length < 20) {
      setErrorMessage('Please upload your unit Board MOI or paste the MOI text first.');
      return;
    }

    setErrorMessage(null);
    setIsScanningMoi(true);

    try {
      const res = await fetch('/api/ai/scan-moi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moiText }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to scan MOI document.');
      }

      setDetectedBoardName(data.boardName || targetBoardSpecific);
      setSpecialInstructions(
        Array.isArray(data.specialInstructions) ? data.specialInstructions : []
      );

      if (
        data.detectedTrack === 'promotion' ||
        data.detectedTrack === 'som' ||
        data.detectedTrack === 'both'
      ) {
        setBoardTrack(data.detectedTrack);
      }

      const found: LocatedMOIRegulation[] = (data.locatedRegulations || []).map(
        (item: any) => ({
          code: item.code || 'AR',
          title: item.title || 'Army Regulation',
          category: item.category || 'Board MOI Subject',
          moiTopics: item.moiTopics || 'Core chapters and board topics',
          selected: true,
        })
      );

      if (found.length === 0) {
        throw new Error(
          'No specific Army regulations were found in the text. Try pasting the Study Subjects section of your MOI.'
        );
      }

      setLocatedRegs(found);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to locate regulations in MOI.');
    } finally {
      setIsScanningMoi(false);
    }
  };

  // Step 2: Pull in all selected MOI regulations in parallel
  const handlePullSelectedMoiRegulations = async () => {
    const selectedList = locatedRegs.filter((r) => r.selected);
    if (selectedList.length === 0) {
      setErrorMessage('Select at least one located regulation to pull into your study guide.');
      return;
    }

    setErrorMessage(null);
    setIsPullingRegs(true);
    setPullProgressText(
      `Pulling ${selectedList.length} regulations & generating flashcards/exams for ${targetBoardSpecific}...`
    );

    try {
      const results = await Promise.all(
        selectedList.map(async (regItem, idx) => {
          const response = await fetch('/api/ai/pull-moi-regulation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              code: regItem.code,
              title: regItem.title,
              category: regItem.category,
              moiTopics: regItem.moiTopics,
              boardTrack,
              boardName: `${targetBoardSpecific} (${detectedBoardName || 'Unit MOI'})`,
            }),
          });

          const data = await response.json();
          if (!response.ok) {
            throw new Error(data?.error || `Failed pulling ${regItem.code}`);
          }

          const regId = `reg-moi-${Date.now()}-${idx}`;
          const newReg: RegulationDoc = {
            id: regId,
            code: regItem.code,
            title: regItem.title,
            category: regItem.category,
            boardTrack,
            publishedDate: data.publishedDate || 'MOI Study Reference',
            isPreset: false,
            contentExcerpt: `MOI FOCUS TOPICS: ${regItem.moiTopics}\n\n${
              data.contentExcerpt || ''
            }`,
            keyHighlights: Array.isArray(data.keyHighlights)
              ? data.keyHighlights
              : [],
            uploadedAt: new Date().toISOString().split('T')[0],
          };

          const newCards: BoardFlashcard[] = (data.flashcards || []).map(
            (fc: any, cIdx: number) => ({
              id: `fc-moi-${Date.now()}-${idx}-${cIdx}`,
              regulationId: regId,
              regCode: regItem.code,
              citation: fc.citation || `${regItem.code} · MOI Topic`,
              category: regItem.category,
              boardTrack,
              difficulty: fc.difficulty || 'NCO Level',
              question: fc.question,
              spokenAnswer: fc.spokenAnswer,
              keyPoints: Array.isArray(fc.keyPoints) ? fc.keyPoints : [],
              mastery: 'unseen',
            })
          );

          const newExams: ExamQuestion[] = (data.examQuestions || []).map(
            (eq: any, eIdx: number) => ({
              id: `eq-moi-${Date.now()}-${idx}-${eIdx}`,
              regulationId: regId,
              regCode: regItem.code,
              citation: eq.citation || `${regItem.code} · MOI Topic`,
              category: regItem.category,
              boardTrack,
              type: eq.type === 'scenario' ? 'scenario' : 'mcq',
              question: eq.question,
              options: Array.isArray(eq.options) ? eq.options : [],
              correctIndex:
                typeof eq.correctIndex === 'number' ? eq.correctIndex : 0,
              modelAnswer: eq.modelAnswer || '',
              explanation: eq.explanation || '',
            })
          );

          return { newReg, newCards, newExams };
        })
      );

      const allNewRegs = results.map((r) => r.newReg);
      const allNewCards = results.flatMap((r) => r.newCards);
      const allNewExams = results.flatMap((r) => r.newExams);

      if (onBatchExtracted) {
        onBatchExtracted(allNewRegs, allNewCards, allNewExams, boardTrack);
      } else if (allNewRegs[0]) {
        onExtracted(allNewRegs[0], allNewCards, allNewExams);
      }

      onClose();
    } catch (err: any) {
      setErrorMessage(
        err?.message || 'Failed to pull selected MOI regulations.'
      );
    } finally {
      setIsPullingRegs(false);
      setPullProgressText('');
    }
  };

  // Single Regulation Upload Handlers
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setIsParsingFile(true);
    setFileName(file.name);

    try {
      const extractedText = await parseUploadedFile(file);
      if (!extractedText || extractedText.length < 30) {
        throw new Error(
          'Could not extract readable text from this file. Please paste the regulation text below.'
        );
      }
      setContentText(extractedText);

      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
      if (!regCode) {
        const match = baseName.match(/\b(AR|ADP|ATP|FM|TC|DA PAM)\s*[\d.-]+/i);
        setRegCode(match ? match[0].toUpperCase() : 'CUSTOM REG');
      }
      if (!title) {
        setTitle(baseName);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Error parsing uploaded document.');
    } finally {
      setIsParsingFile(false);
    }
  };

  const handleLoadSampleSingle = () => {
    setRegCode('AR 600-8-19');
    setTitle('Enlisted Promotions and Demotions (Semicentralized Boards)');
    setCategory('Promotions & NCO Evaluation');
    setBoardTrack('promotion');
    setContentText(SAMPLE_SINGLE_EXCERPT);
    setFileName('AR_600-8-19_Chapter_3.txt');
    setErrorMessage(null);
  };

  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentText || contentText.trim().length < 30) {
      setErrorMessage(
        'Please upload a regulation document or paste at least 30 characters of doctrinal text.'
      );
      return;
    }

    setErrorMessage(null);
    setIsExtracting(true);

    try {
      const finalCode = regCode.trim() || 'AR / MOI';
      const finalTitle = title.trim() || 'Uploaded Army Regulation Excerpt';

      const response = await fetch('/api/ai/extract-regulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          regCode: finalCode,
          title: finalTitle,
          category,
          boardTrack,
          contentText,
          cardCount,
          examCount,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Extraction failed.');
      }

      const regId = `reg-custom-${Date.now()}`;
      const newReg: RegulationDoc = {
        id: regId,
        code: finalCode,
        title: finalTitle,
        category,
        boardTrack,
        publishedDate: 'Custom Upload',
        isPreset: false,
        contentExcerpt: contentText.slice(0, 25000),
        keyHighlights: Array.isArray(data.keyHighlights)
          ? data.keyHighlights
          : [],
        uploadedAt: new Date().toISOString().split('T')[0],
      };

      const newFlashcards: BoardFlashcard[] = (data.flashcards || []).map(
        (fc: any, idx: number) => ({
          id: `fc-${Date.now()}-${idx}`,
          regulationId: regId,
          regCode: finalCode,
          citation: fc.citation || `${finalCode} · Extracted`,
          category,
          boardTrack,
          difficulty: fc.difficulty || 'NCO Level',
          question: fc.question,
          spokenAnswer: fc.spokenAnswer,
          keyPoints: Array.isArray(fc.keyPoints) ? fc.keyPoints : [],
          mastery: 'unseen',
        })
      );

      const newExamQuestions: ExamQuestion[] = (data.examQuestions || []).map(
        (eq: any, idx: number) => ({
          id: `eq-${Date.now()}-${idx}`,
          regulationId: regId,
          regCode: finalCode,
          citation: eq.citation || `${finalCode} · Extracted`,
          category,
          boardTrack,
          type: eq.type === 'scenario' ? 'scenario' : 'mcq',
          question: eq.question,
          options: Array.isArray(eq.options) ? eq.options : [],
          correctIndex:
            typeof eq.correctIndex === 'number' ? eq.correctIndex : 0,
          modelAnswer: eq.modelAnswer || '',
          explanation: eq.explanation || '',
        })
      );

      onExtracted(newReg, newFlashcards, newExamQuestions);
      onClose();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to generate study material.');
    } finally {
      setIsExtracting(false);
    }
  };

  const toggleLocatedSelection = (idx: number) => {
    setLocatedRegs((prev) =>
      prev.map((item, i) =>
        i === idx ? { ...item, selected: !item.selected } : item
      )
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#121814] border border-[#26312A] rounded-lg p-6 text-[#F1F5F2] shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#26312A]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-mono text-[#D4AF37] tracking-wider">
                DOCTRINE INGESTION · BOARD MOI AUTO-LOCATOR
              </p>
              <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight mt-0.5">
                Load Full Unit Board MOI or Individual Regulation
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="sm:hidden p-1.5 text-[#94A398] hover:text-[#F1F5F2] rounded-md transition-colors shrink-0"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-3">
            {/* Mode Switcher */}
            <div className="w-full sm:w-auto grid grid-cols-2 sm:flex items-center gap-1 p-1 bg-[#0B0F0C] border border-[#26312A] rounded-md">
              <button
                type="button"
                onClick={() => {
                  setIngestMode('full-moi');
                  setErrorMessage(null);
                }}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-xs transition-colors text-center truncate ${
                  ingestMode === 'full-moi'
                    ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                    : 'text-[#94A398] hover:text-[#F1F5F2]'
                }`}
              >
                01. Entire Board MOI
              </button>
              <button
                type="button"
                onClick={() => {
                  setIngestMode('single-reg');
                  setErrorMessage(null);
                }}
                className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-xs transition-colors text-center truncate ${
                  ingestMode === 'single-reg'
                    ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                    : 'text-[#94A398] hover:text-[#F1F5F2]'
                }`}
              >
                02. Single PDF / File
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="hidden sm:inline-flex p-2 text-[#94A398] hover:text-[#F1F5F2] rounded-md transition-colors shrink-0"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MODE 1: FULL BOARD MOI AUTO-LOCATOR & PULLER */}
        {ingestMode === 'full-moi' ? (
          <div className="mt-5 space-y-5">
            {/* Target Board Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono text-[#94A398] mb-1.5">
                  SPECIFIC BOARD YOU ARE PREPARING FOR
                </label>
                <select
                  value={targetBoardSpecific}
                  onChange={(e) => {
                    const val = e.target.value;
                    setTargetBoardSpecific(val);
                    if (val.includes('Promotion')) {
                      setBoardTrack('promotion');
                    } else if (val.includes('Month') || val.includes('Quarter')) {
                      setBoardTrack('som');
                    } else {
                      setBoardTrack('both');
                    }
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="SGT (E-5) Promotion Board">
                    SGT (E-5) Promotion Board
                  </option>
                  <option value="SSG (E-6) Promotion Board">
                    SSG (E-6) Promotion Board
                  </option>
                  <option value="Soldier of the Month / Quarter Board (E-1 to E-4)">
                    Soldier of the Month / Quarter Board (E-1 to E-4)
                  </option>
                  <option value="NCO of the Month / Quarter Board (E-5 to E-6)">
                    NCO of the Month / Quarter Board (E-5 to E-6)
                  </option>
                  <option value="Sgt. Audie Murphy / Sgt. Morales Club Board">
                    Sgt. Audie Murphy / Sgt. Morales Club Board
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-[#94A398] mb-1.5">
                  UPLOAD MOI DOCUMENT (PDF, DOCX, TXT)
                </label>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    ref={moiFileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={handleMoiFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => moiFileInputRef.current?.click()}
                    disabled={isParsingFile || isScanningMoi || isPullingRegs}
                    className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-[#18201B] hover:bg-[#222D26] border border-[#38473D] text-[#F1F5F2] rounded-md transition-colors whitespace-nowrap"
                  >
                    <Upload className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span className="truncate">
                      {isParsingFile
                        ? 'Parsing MOI...'
                        : moiFileName
                        ? moiFileName
                        : 'Upload Unit MOI File'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadSampleMoi}
                    disabled={isParsingFile || isScanningMoi || isPullingRegs}
                    className="px-3 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#18201B] border border-[#D4AF37]/40 rounded-md transition-colors whitespace-nowrap text-center"
                  >
                    Load Sample Battalion MOI
                  </button>
                </div>
              </div>
            </div>

            {/* MOI Text Input & Scan Trigger */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-mono text-[#94A398]">
                  BOARD MOI TEXT (UPLOAD FILE ABOVE OR PASTE ENTIRE MEMORANDUM)
                </label>
                <button
                  type="button"
                  onClick={handleScanMoi}
                  disabled={isScanningMoi || isPullingRegs || !moiText.trim()}
                  className="px-4 py-1.5 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] disabled:opacity-50 rounded-xs transition-colors whitespace-nowrap text-center"
                >
                  {isScanningMoi
                    ? 'Scanning MOI for Regulations...'
                    : 'Scan MOI & Locate All Regulations'}
                </button>
              </div>
              <textarea
                rows={locatedRegs.length > 0 ? 4 : 7}
                value={moiText}
                onChange={(e) => setMoiText(e.target.value)}
                placeholder="Upload your unit's Promotion or Soldier of the Month Board MOI (PDF, DOCX, TXT) or paste the memorandum here. The system will automatically locate every AR, ADP, FM, TC, and DA PAM listed..."
                className="w-full p-3 text-xs font-mono leading-relaxed bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            {/* Step 2 Results: Located Regulations Checklist */}
            {locatedRegs.length > 0 && (
              <div className="p-5 bg-[#0B0F0C] border border-[#26312A] rounded-lg space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#26312A]">
                  <div>
                    <p className="text-xs font-mono text-[#D4AF37]">
                      LOCATED {locatedRegs.length} PUBLICATIONS IN MOI ·{' '}
                      {detectedBoardName.toUpperCase()}
                    </p>
                    <p className="text-xs text-[#94A398] mt-0.5">
                      Uncheck any publication you do not need, then click{' '}
                      <strong className="text-[#F1F5F2]">
                        Pull Selected Regulations into Study Guide
                      </strong>{' '}
                      to retrieve doctrinal summaries, flashcards, and exam items.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setLocatedRegs((prev) =>
                          prev.map((r) => ({ ...r, selected: true }))
                        )
                      }
                      className="text-xs font-mono text-[#D4AF37] hover:underline"
                    >
                      Select All
                    </button>
                    <span className="text-[#26312A]">|</span>
                    <button
                      type="button"
                      onClick={() =>
                        setLocatedRegs((prev) =>
                          prev.map((r) => ({ ...r, selected: false }))
                        )
                      }
                      className="text-xs font-mono text-[#94A398] hover:text-[#F1F5F2]"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {specialInstructions.length > 0 && (
                  <div className="p-3 bg-[#121814] border border-[#26312A] rounded-md text-xs space-y-1">
                    <p className="font-mono text-[#D4AF37]">
                      MOI SPECIAL INSTRUCTIONS & UNIFORM NOTES:
                    </p>
                    <ul className="list-disc list-inside text-[#94A398] space-y-0.5">
                      {specialInstructions.map((inst, idx) => (
                        <li key={idx}>{inst}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                  {locatedRegs.map((reg, idx) => {
                    const alreadyInLibrary = isAlreadyLoaded(reg.code);
                    return (
                      <div
                        key={`${reg.code}-${idx}`}
                        onClick={() => toggleLocatedSelection(idx)}
                        className={`cursor-pointer p-3.5 rounded-md border transition-colors flex items-start gap-3 ${
                          reg.selected
                            ? 'bg-[#18201B] border-[#D4AF37]'
                            : 'bg-[#121814] border-[#26312A] opacity-60 hover:opacity-100'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 mt-0.5 rounded-xs border flex items-center justify-center shrink-0 ${
                            reg.selected
                              ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0F0C]'
                              : 'border-[#38473D] bg-[#0B0F0C]'
                          }`}
                        >
                          {reg.selected && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2 text-xs font-mono">
                            <span className="font-semibold text-[#D4AF37]">
                              {reg.code}
                            </span>
                            <span className="text-[#94A398] truncate">
                              {alreadyInLibrary
                                ? 'In Library (Will Add MOI Topic Qs)'
                                : reg.category}
                            </span>
                          </div>
                          <p className="text-sm font-display font-bold text-[#F1F5F2] mt-0.5 truncate">
                            {reg.title}
                          </p>
                          <p className="text-xs text-[#94A398] mt-1 line-clamp-2">
                            MOI Focus: {reg.moiTopics}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="flex items-center gap-2.5 p-3 bg-[#DC2626]/15 border border-[#DC2626]/40 rounded-md text-xs text-[#FCA5A5]">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#26312A]">
              <span className="text-xs font-mono text-[#94A398]">
                {pullProgressText ||
                  (locatedRegs.length > 0
                    ? `${
                        locatedRegs.filter((r) => r.selected).length
                      } of ${locatedRegs.length} regulations selected (6 Flashcards + 5 Exam Qs per reg)`
                    : 'Step 1: Upload or paste MOI, then click Scan MOI')}
              </span>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isScanningMoi || isPullingRegs}
                  className="px-4 py-2 text-xs font-medium text-[#94A398] hover:text-[#F1F5F2] border border-[#26312A] sm:border-0 rounded-md transition-colors text-center"
                >
                  Cancel
                </button>

                {locatedRegs.length === 0 ? (
                  <button
                    type="button"
                    onClick={handleScanMoi}
                    disabled={isScanningMoi || isParsingFile || !moiText.trim()}
                    className="px-5 py-2.5 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] disabled:opacity-50 rounded-md transition-colors text-center"
                  >
                    {isScanningMoi
                      ? 'Scanning MOI Document...'
                      : 'Scan MOI & Locate Regulations'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handlePullSelectedMoiRegulations}
                    disabled={
                      isPullingRegs ||
                      locatedRegs.filter((r) => r.selected).length === 0
                    }
                    className="flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] disabled:opacity-50 rounded-md transition-colors text-center"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isPullingRegs
                        ? 'Pulling Regulations & Building Study Guide...'
                        : `Pull ${
                            locatedRegs.filter((r) => r.selected).length
                          } Regulations into Study Guide`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* MODE 2: SINGLE REGULATION UPLOAD */
          <form onSubmit={handleSingleSubmit} className="mt-5 space-y-5">
            <div className="p-4 bg-[#0B0F0C] border border-dashed border-[#38473D] rounded-md">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-[#18201B] border border-[#26312A] rounded-md text-[#D4AF37]">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#F1F5F2]">
                      {fileName
                        ? `Loaded: ${fileName}`
                        : 'Upload Single PDF, DOCX, or TXT Regulation'}
                    </p>
                    <p className="text-xs text-[#94A398] mt-0.5">
                      Supports official APD PDFs, Word documents, or plain text excerpts
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isParsingFile || isExtracting}
                    className="px-3.5 py-2 text-xs font-medium bg-[#18201B] hover:bg-[#222D26] border border-[#38473D] text-[#F1F5F2] rounded-md transition-colors whitespace-nowrap text-center"
                  >
                    {isParsingFile ? 'Parsing PDF...' : 'Select File'}
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadSampleSingle}
                    disabled={isParsingFile || isExtracting}
                    className="px-3.5 py-2 text-xs font-medium text-[#D4AF37] hover:bg-[#18201B] border border-[#D4AF37]/40 rounded-md transition-colors whitespace-nowrap text-center"
                  >
                    Load AR 600-8-19
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-mono text-[#94A398] mb-1.5">
                  PUBLICATION CODE
                </label>
                <input
                  type="text"
                  value={regCode}
                  onChange={(e) => setRegCode(e.target.value)}
                  placeholder="e.g., AR 600-8-19"
                  className="w-full px-3 py-2 text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-mono text-[#94A398] mb-1.5">
                  REGULATION TITLE / SUBJECT
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Enlisted Promotions and Demotions"
                  className="w-full px-3 py-2 text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-mono text-[#94A398] mb-1.5">
                  MOI SUBJECT CATEGORY
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="Leadership & Counseling">
                    Leadership & Counseling
                  </option>
                  <option value="Command Policy, EO & SHARP">
                    Command Policy, EO & SHARP
                  </option>
                  <option value="Promotions & NCO Evaluation">
                    Promotions & NCO Evaluation
                  </option>
                  <option value="Drill, Ceremonies & Board Etiquette">
                    Drill, Ceremonies & Board Etiquette
                  </option>
                  <option value="Physical Readiness & H2F">
                    Physical Readiness & H2F
                  </option>
                  <option value="Uniforms, Appearance & Customs">
                    Uniforms, Appearance & Customs
                  </option>
                  <option value="Weapons, Tactics & First Aid">
                    Weapons, Tactics & First Aid
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-[#94A398] mb-1.5">
                  TARGET BOARD FOCUS
                </label>
                <select
                  value={boardTrack}
                  onChange={(e) => setBoardTrack(e.target.value as BoardTrack)}
                  className="w-full px-3 py-2 text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="both">Both Promotion & SOM Boards</option>
                  <option value="promotion">SGT / SSG Promotion Board</option>
                  <option value="som">Soldier / NCO of the Month</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono text-[#94A398] mb-1.5">
                  QUESTIONS PULLED PER PDF / REGULATION
                </label>
                <select
                  value={`${cardCount}-${examCount}`}
                  onChange={(e) => {
                    const [c, q] = e.target.value.split('-').map(Number);
                    setCardCount(c);
                    setExamCount(q);
                  }}
                  className="w-full px-3 py-2 text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="8-6">Standard (8 Flashcards + 6 Exam Qs)</option>
                  <option value="10-8">Recommended (10 Flashcards + 8 Exam Qs)</option>
                  <option value="14-10">High-Density PDF (14 Flashcards + 10 Exam Qs)</option>
                  <option value="18-12">Full Chapter Bank (18 Flashcards + 12 Exam Qs)</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-mono text-[#94A398]">
                  REGULATION TEXT EXCERPT (INSPECT OR PASTE CHAPTERS)
                </label>
                <span className="text-xs font-mono text-[#94A398] tabular-nums">
                  {contentText.length.toLocaleString()} chars
                </span>
              </div>
              <textarea
                rows={7}
                value={contentText}
                onChange={(e) => setContentText(e.target.value)}
                placeholder="Paste chapters, paragraphs, or regulation text here..."
                className="w-full p-3 text-xs font-mono leading-relaxed bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
              />
            </div>

            {errorMessage && (
              <div className="flex items-center gap-2.5 p-3 bg-[#DC2626]/15 border border-[#DC2626]/40 rounded-md text-xs text-[#FCA5A5]">
                <AlertCircle className="w-4 h-4 shrink-0 text-[#DC2626]" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-3 border-t border-[#26312A]">
              <button
                type="button"
                onClick={onClose}
                disabled={isExtracting}
                className="px-4 py-2 text-xs font-medium text-[#94A398] hover:text-[#F1F5F2] border border-[#26312A] sm:border-0 rounded-md transition-colors text-center"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isExtracting || isParsingFile}
                className="flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] disabled:opacity-50 rounded-md transition-colors text-center"
              >
                <span>
                  {isExtracting
                    ? `Extracting ${cardCount} Flashcards & ${examCount} Exam Questions...`
                    : `Pull ${cardCount} Flashcards & ${examCount} Exam Questions`}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
