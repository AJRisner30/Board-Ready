import React, { useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Volume2,
  Eye,
  EyeOff,
  Award,
} from 'lucide-react';
import { VERBATIM_ITEMS } from '../data/presetDoctrine';
import { VerbatimItem } from '../types';

type DrillMode = 'study' | 'cloze' | 'verbatim';

export const CreedsDrillView: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(VERBATIM_ITEMS[0].id);
  const [drillMode, setDrillMode] = useState<DrillMode>('cloze');
  const [clozeInputs, setClozeInputs] = useState<Record<string, string>>({});
  const [clozeChecked, setClozeChecked] = useState(false);
  const [verbatimText, setVerbatimText] = useState('');
  const [verbatimScore, setVerbatimScore] = useState<{
    accuracy: number;
    matchedWords: number;
    totalWords: number;
  } | null>(null);
  const [peekReference, setPeekReference] = useState(false);

  const activeItem: VerbatimItem =
    VERBATIM_ITEMS.find((item) => item.id === selectedId) || VERBATIM_ITEMS[0];

  const handleSelectItem = (id: string) => {
    setSelectedId(id);
    setClozeInputs({});
    setClozeChecked(false);
    setVerbatimText('');
    setVerbatimScore(null);
    setPeekReference(false);
  };

  const handleSpeakStanza = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.96;
    window.speechSynthesis.speak(utterance);
  };

  const normalizeWord = (w: string) =>
    w.toLowerCase().replace(/[^a-z0-9]/g, '');

  const handleGradeVerbatim = () => {
    const targetFull = activeItem.stanzas.join(' ');
    const targetWords = targetFull
      .split(/\s+/)
      .map(normalizeWord)
      .filter(Boolean);
    const userWords = verbatimText
      .split(/\s+/)
      .map(normalizeWord)
      .filter(Boolean);

    if (userWords.length === 0) return;

    let matches = 0;
    const targetFreq: Record<string, number> = {};
    targetWords.forEach((w) => {
      targetFreq[w] = (targetFreq[w] || 0) + 1;
    });

    userWords.forEach((uw) => {
      if (targetFreq[uw] && targetFreq[uw] > 0) {
        matches++;
        targetFreq[uw]--;
      }
    });

    const accuracy = Math.min(
      100,
      Math.round((matches / targetWords.length) * 100)
    );
    setVerbatimScore({
      accuracy,
      matchedWords: matches,
      totalWords: targetWords.length,
    });
  };

  // Build cloze tokens for a stanza
  const renderClozeStanza = (stanza: string, stanzaIdx: number) => {
    const tokens = stanza.split(' ');
    const keywordSet = new Set(
      activeItem.criticalKeywords.map((k) => normalizeWord(k))
    );

    return (
      <p className="text-sm sm:text-base leading-loose text-[#F1F5F2]">
        {tokens.map((token, tokenIdx) => {
          const clean = normalizeWord(token);
          const isBlank = keywordSet.has(clean);
          const keyId = `${stanzaIdx}-${tokenIdx}`;

          if (!isBlank) {
            return <span key={keyId}>{token} </span>;
          }

          const trailingPunct = token.match(/[^a-zA-Z0-9]+$/)?.[0] || '';
          const userVal = clozeInputs[keyId] || '';
          const isCorrect = normalizeWord(userVal) === clean;

          return (
            <span key={keyId} className="inline-block mr-1.5 my-1">
              <input
                type="text"
                value={userVal}
                onChange={(e) =>
                  setClozeInputs((prev) => ({
                    ...prev,
                    [keyId]: e.target.value,
                  }))
                }
                placeholder="________"
                className={`px-2 py-0.5 text-xs sm:text-sm font-mono rounded-xs border w-32 focus:outline-none ${
                  clozeChecked
                    ? isCorrect
                      ? 'bg-[#16A34A]/20 border-[#16A34A] text-[#86EFAC]'
                      : 'bg-[#DC2626]/20 border-[#DC2626] text-[#FCA5A5]'
                    : 'bg-[#0B0F0C] border-[#D4AF37]/60 text-[#D4AF37]'
                }`}
              />
              {clozeChecked && !isCorrect && (
                <span className="text-xs font-mono text-[#86EFAC] ml-1">
                  [{token.replace(/[^a-zA-Z0-9-]/g, '')}]
                </span>
              )}
              {trailingPunct}{' '}
            </span>
          );
        })}
      </p>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Item Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#121814] border border-[#26312A] rounded-lg p-5">
        <div>
          <p className="text-xs font-mono text-[#D4AF37] tracking-wider">
            MANDATORY VERBATIM RECITATION · ZERO-HESITATION MEMORY DRILLS
          </p>
          <h1 className="text-2xl font-display font-bold text-[#F1F5F2] mt-0.5">
            NCO Creed, Soldier's Creed, General Orders & Army Song
          </h1>
        </div>

        {/* Drill Mode Segmented Selector (Responsive 3-col grid on mobile) */}
        <div className="w-full lg:w-auto grid grid-cols-3 sm:flex items-center gap-1 p-1 bg-[#0B0F0C] border border-[#26312A] rounded-md">
          <button
            type="button"
            onClick={() => setDrillMode('study')}
            className={`px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-xs transition-colors text-center truncate ${
              drillMode === 'study'
                ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                : 'text-[#94A398] hover:text-[#F1F5F2]'
            }`}
          >
            01. Text & Audio
          </button>
          <button
            type="button"
            onClick={() => setDrillMode('cloze')}
            className={`px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-xs transition-colors text-center truncate ${
              drillMode === 'cloze'
                ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                : 'text-[#94A398] hover:text-[#F1F5F2]'
            }`}
          >
            02. Keyword Drill
          </button>
          <button
            type="button"
            onClick={() => setDrillMode('verbatim')}
            className={`px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-xs transition-colors text-center truncate ${
              drillMode === 'verbatim'
                ? 'bg-[#D4AF37] text-[#0B0F0C] font-semibold'
                : 'text-[#94A398] hover:text-[#F1F5F2]'
            }`}
          >
            03. Verbatim Test
          </button>
        </div>
      </div>

      {/* Two-Column Split: Left 4 Cols Creed Navigation & Board Tips / Right 8 Cols Interactive Drill Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Creed & Orders Selector + Board Room Tips */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#121814] border border-[#26312A] rounded-lg p-5 space-y-3">
            <h2 className="text-xs font-mono text-[#94A398] tracking-wider">
              SELECT MANDATORY BOARD ITEM
            </h2>
            <div className="space-y-2">
              {VERBATIM_ITEMS.map((item) => {
                const isSelected = item.id === activeItem.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectItem(item.id)}
                    className={`w-full text-left p-3.5 rounded-md border transition-colors ${
                      isSelected
                        ? 'bg-[#18201B] border-[#D4AF37] text-[#F1F5F2]'
                        : 'bg-[#0B0F0C] border-[#26312A] text-[#94A398] hover:text-[#F1F5F2]'
                    }`}
                  >
                    <p className="text-xs font-mono text-[#D4AF37]">
                      {item.citation}
                    </p>
                    <p className="text-base font-display font-bold text-[#F1F5F2] mt-0.5">
                      {item.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* CSM Board Room Execution Tips */}
          <div className="bg-[#121814] border border-[#26312A] rounded-lg p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-[#D4AF37]">
              <Award className="w-4 h-4" />
              <span>BOARD ROOM RECITATION TIPS</span>
            </div>
            <ul className="space-y-2.5 text-xs text-[#94A398] leading-relaxed">
              {activeItem.boardTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono text-[#D4AF37] font-semibold">
                    0{idx + 1}.
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right Zone: Interactive Verbatim Stage */}
        <div className="lg:col-span-8 bg-[#121814] border border-[#26312A] rounded-lg p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#26312A]">
            <div>
              <p className="text-xs font-mono text-[#D4AF37]">
                {activeItem.citation}
              </p>
              <h2 className="text-2xl font-display font-bold text-[#F1F5F2] mt-0.5">
                {activeItem.title}
              </h2>
              <p className="text-xs text-[#94A398] mt-0.5">
                {activeItem.subtitle}
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleSpeakStanza(activeItem.stanzas.join(' '))}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#0B0F0C] hover:bg-[#18201B] border border-[#26312A] text-[#D4AF37] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-4 h-4" />
              <span>Listen to Cadence</span>
            </button>
          </div>

          {/* Mode 1: Study View */}
          {drillMode === 'study' && (
            <div className="space-y-4">
              {activeItem.stanzas.map((stanza, idx) => (
                <div
                  key={idx}
                  className="p-5 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-2"
                >
                  <div className="flex items-center justify-between text-xs font-mono text-[#94A398]">
                    <span>STANZA / PARAGRAPH 0{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() => handleSpeakStanza(stanza)}
                      className="text-[#D4AF37] hover:underline"
                    >
                      Play Audio
                    </button>
                  </div>
                  <p className="text-base leading-relaxed text-[#F1F5F2]">
                    {stanza}
                  </p>
                </div>
              ))}
            </div>
          )}

          {/* Mode 2: Missing Keyword Cloze Drill */}
          {drillMode === 'cloze' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-mono text-[#94A398]">
                <span>
                  Fill in the high-probability doctrinal keywords below:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setClozeInputs({});
                      setClozeChecked(false);
                    }}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1 px-2.5 py-1.5 bg-[#0B0F0C] border border-[#26312A] text-[#94A398] hover:text-[#F1F5F2] rounded-xs whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    <span>Clear Blanks</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setClozeChecked((prev) => !prev)}
                    className="flex-1 sm:flex-initial flex items-center justify-center gap-1 px-3 py-1.5 bg-[#D4AF37] text-[#0B0F0C] font-semibold rounded-xs whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {clozeChecked ? 'Hide Solutions' : 'Check Verbatim Blanks'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {activeItem.stanzas.map((stanza, idx) => (
                  <div
                    key={idx}
                    className="p-5 bg-[#0B0F0C] border border-[#26312A] rounded-md"
                  >
                    <p className="text-xs font-mono text-[#D4AF37] mb-2">
                      PARAGRAPH 0{idx + 1}
                    </p>
                    {renderClozeStanza(stanza, idx)}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Mode 3: Full Verbatim Recall Test */}
          {drillMode === 'verbatim' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#94A398]">
                  Recite or type the full text from memory without hesitation:
                </span>
                <button
                  type="button"
                  onClick={() => setPeekReference((prev) => !prev)}
                  className="flex items-center gap-1.5 text-xs font-mono text-[#D4AF37] hover:underline"
                >
                  {peekReference ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide Official Text</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Peek Official Text</span>
                    </>
                  )}
                </button>
              </div>

              {peekReference && (
                <div className="p-4 bg-[#0B0F0C] border border-[#D4AF37]/40 rounded-md text-xs text-[#94A398] space-y-2">
                  {activeItem.stanzas.map((s, i) => (
                    <p key={i}>{s}</p>
                  ))}
                </div>
              )}

              <textarea
                rows={8}
                value={verbatimText}
                onChange={(e) => setVerbatimText(e.target.value)}
                placeholder={`Type ${activeItem.title} from memory...`}
                className="w-full p-4 text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37] leading-relaxed"
              />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setVerbatimText('');
                    setVerbatimScore(null);
                  }}
                  className="px-3 py-2 text-xs font-medium text-[#94A398] hover:text-[#F1F5F2] border border-[#26312A] sm:border-0 rounded-md"
                >
                  Reset Recall Box
                </button>
                <button
                  type="button"
                  onClick={handleGradeVerbatim}
                  disabled={!verbatimText.trim()}
                  className="px-5 py-2.5 text-xs font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] disabled:opacity-50 rounded-md transition-colors text-center"
                >
                  Verify Verbatim Accuracy
                </button>
              </div>

              {verbatimScore && (
                <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md flex items-center justify-between">
                  <div>
                    <p className="text-xs font-mono text-[#D4AF37]">
                      VERBATIM FIDELITY SCORE
                    </p>
                    <p className="text-xs text-[#94A398] mt-0.5 tabular-nums">
                      Matched {verbatimScore.matchedWords} of{' '}
                      {verbatimScore.totalWords} official words
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-display font-bold text-[#F1F5F2] tabular-nums">
                      {verbatimScore.accuracy}%
                    </p>
                    <p
                      className={`text-xs font-mono font-semibold ${
                        verbatimScore.accuracy >= 90
                          ? 'text-[#86EFAC]'
                          : 'text-[#FDE68A]'
                      }`}
                    >
                      {verbatimScore.accuracy >= 90
                        ? '● BOARD GO'
                        : '▲ KEEP DRILLING'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
