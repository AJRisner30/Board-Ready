import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  ClipboardCheck,
} from 'lucide-react';
import {
  ExamQuestion,
  RegulationDoc,
  BoardTrack,
  ScenarioGradeResult,
  ExamAARRecord,
} from '../types';

interface PracticeExamViewProps {
  examQuestions: ExamQuestion[];
  regulations: RegulationDoc[];
  selectedRegFilter: string;
  onSelectRegFilter: (regId: string) => void;
  activeTrack: BoardTrack;
  aarHistory: ExamAARRecord[];
  onRecordAAR: (record: ExamAARRecord) => void;
  onAddGeneratedExamQuestions: (newQuestions: ExamQuestion[]) => void;
}

export const PracticeExamView: React.FC<PracticeExamViewProps> = ({
  examQuestions,
  regulations,
  selectedRegFilter,
  onSelectRegFilter,
  activeTrack,
  aarHistory,
  onRecordAAR,
  onAddGeneratedExamQuestions,
}) => {
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [scenarioInputs, setScenarioInputs] = useState<Record<string, string>>({});
  const [scenarioGrades, setScenarioGrades] = useState<
    Record<string, ScenarioGradeResult>
  >({});
  const [gradingScenarioId, setGradingScenarioId] = useState<string | null>(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeQuestions = examQuestions.filter((q) => {
    const matchesReg =
      selectedRegFilter === 'all' || q.regulationId === selectedRegFilter;
    const matchesTrack =
      activeTrack === 'both' ||
      q.boardTrack === 'both' ||
      q.boardTrack === activeTrack;
    return matchesReg && matchesTrack;
  });

  useEffect(() => {
    setMcqAnswers({});
    setScenarioInputs({});
    setScenarioGrades({});
    setIsSubmitted(false);
  }, [selectedRegFilter, activeTrack]);

  const gradeScenarioLocally = (
    q: ExamQuestion,
    userAnswer: string
  ): ScenarioGradeResult => {
    const trimmed = (userAnswer || '').trim();
    if (!trimmed) {
      return {
        score: 0,
        isGo: false,
        feedback: `NO-GO (0/100): No written response submitted for ${q.citation}. Review the official doctrinal standard below.`,
        strengths: [],
        improvements: [
          `Provide a complete NCO action plan grounded in ${q.citation}.`,
          'Address the board panel ("Sergeant Major, ...") and specify counseling and chain-of-command steps.',
        ],
      };
    }

    const lowerUser = trimmed.toLowerCase();
    const lowerModel = (q.modelAnswer || '').toLowerCase();
    const stopWords = new Set([
      'the', 'and', 'for', 'that', 'this', 'with', 'from', 'your', 'are', 'was',
      'were', 'will', 'would', 'should', 'could', 'into', 'upon', 'have', 'has',
      'had', 'not', 'but', 'what', 'when', 'where', 'which', 'who', 'whom', 'must',
      'their', 'they', 'them', 'then', 'than', 'also', 'immediately', 'ensure',
    ]);

    const modelKeywords = Array.from(
      new Set(
        lowerModel
          .replace(/[^a-z0-9\s-]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 4 && !stopWords.has(w))
      )
    );
    const matched = modelKeywords.filter((kw) => lowerUser.includes(kw));
    const ratio =
      modelKeywords.length > 0
        ? matched.length / Math.min(modelKeywords.length, 10)
        : 0.7;

    const hasSalutation = /sergeant major|first sergeant|csm|1sg|board/i.test(trimmed);
    const hasCitation =
      /ar\s*\d|adp\s*\d|fm\s*\d|tc\s*\d|da\s*pam|para|regulation|doctrine/i.test(trimmed) ||
      lowerUser.includes(q.regCode.toLowerCase());
    const words = trimmed.split(/\s+/).filter(Boolean).length;

    const score = Math.max(
      25,
      Math.min(
        98,
        Math.round(
          Math.min(1, ratio) * 65 +
            (hasSalutation ? 10 : 0) +
            (hasCitation ? 10 : 5) +
            (words >= 12 ? 15 : Math.min(12, words))
        )
      )
    );
    const isGo = score >= 75;

    const strengths: string[] = [];
    const improvements: string[] = [];

    if (hasSalutation) {
      strengths.push('Proper military address to the board panel.');
    } else {
      improvements.push('Begin your response by addressing the board ("Sergeant Major, ...").');
    }
    if (hasCitation) {
      strengths.push(`Cited governing doctrine (${q.citation}).`);
    } else {
      improvements.push(`Explicitly cite ${q.citation} in your response.`);
    }
    if (ratio >= 0.45) {
      strengths.push('Included core doctrinal NCO corrective action steps.');
    } else {
      improvements.push(
        `Include key doctrinal elements from ${q.citation}: ${modelKeywords
          .slice(0, 5)
          .join(', ')}.`
      );
    }

    return {
      score,
      isGo,
      feedback: isGo
        ? `BOARD GO (${score}/100): Doctrinally sound NCO response aligned with ${q.citation}.`
        : `NO-GO (${score}/100): Response needs stronger doctrinal specificity under ${q.citation}. Compare your answer with the official standard below.`,
      strengths: strengths.length > 0 ? strengths : ['Submitted situational leadership response.'],
      improvements:
        improvements.length > 0
          ? improvements
          : [`Reference the exact paragraph from ${q.citation} for maximum board points.`],
    };
  };

  const handleGradeSingleScenario = async (q: ExamQuestion) => {
    const answerText = scenarioInputs[q.id]?.trim();
    if (!answerText) {
      setErrorMsg('Please type your written scenario response in the box before clicking Grade.');
      return;
    }

    setGradingScenarioId(q.id);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/ai/grade-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q.question,
          citation: q.citation,
          modelAnswer: q.modelAnswer,
          userAnswer: answerText,
        }),
      });

      const data = await response.json();
      if (!response.ok || typeof data?.score !== 'number') {
        const localGrade = gradeScenarioLocally(q, answerText);
        setScenarioGrades((prev) => ({
          ...prev,
          [q.id]: localGrade,
        }));
      } else {
        setScenarioGrades((prev) => ({
          ...prev,
          [q.id]: data,
        }));
      }
    } catch {
      const localGrade = gradeScenarioLocally(q, answerText);
      setScenarioGrades((prev) => ({
        ...prev,
        [q.id]: localGrade,
      }));
    } finally {
      setGradingScenarioId(null);
    }
  };

  const handleSubmitExam = async () => {
    setErrorMsg(null);

    // Grade ALL scenario questions on exam submission (both answered and unanswered)
    const allScenarios = activeQuestions.filter((q) => q.type === 'scenario');
    const updatedScenarioGrades: Record<string, ScenarioGradeResult> = {
      ...scenarioGrades,
    };

    const scenariosToGrade = allScenarios.filter((q) => !updatedScenarioGrades[q.id]);

    if (scenariosToGrade.length > 0) {
      setGradingScenarioId(scenariosToGrade[0].id);
      await Promise.all(
        scenariosToGrade.map(async (scen) => {
          const text = (scenarioInputs[scen.id] || '').trim();
          if (!text) {
            updatedScenarioGrades[scen.id] = gradeScenarioLocally(scen, '');
            return;
          }
          try {
            const res = await fetch('/api/ai/grade-scenario', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                question: scen.question,
                citation: scen.citation,
                modelAnswer: scen.modelAnswer,
                userAnswer: text,
              }),
            });
            if (res.ok) {
              const gradeData = await res.json();
              if (typeof gradeData?.score === 'number') {
                updatedScenarioGrades[scen.id] = gradeData;
                return;
              }
            }
            updatedScenarioGrades[scen.id] = gradeScenarioLocally(scen, text);
          } catch {
            updatedScenarioGrades[scen.id] = gradeScenarioLocally(scen, text);
          }
        })
      );
    }

    setGradingScenarioId(null);
    setScenarioGrades(updatedScenarioGrades);
    setIsSubmitted(true);

    // Compute total score
    let earnedPoints = 0;
    activeQuestions.forEach((q) => {
      if (q.type === 'mcq') {
        if (mcqAnswers[q.id] === q.correctIndex) {
          earnedPoints += 100;
        }
      } else {
        const grade = updatedScenarioGrades[q.id];
        if (grade) {
          earnedPoints += grade.score;
        }
      }
    });

    const scorePercent =
      activeQuestions.length > 0
        ? Math.round(earnedPoints / activeQuestions.length)
        : 0;

    const uniqueRegCodes = Array.from(
      new Set(activeQuestions.map((q) => q.regCode))
    );

    onRecordAAR({
      id: `aar-${Date.now()}`,
      date: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      boardTrack: activeTrack,
      totalQuestions: activeQuestions.length,
      scorePercent,
      status: scorePercent >= 75 ? 'GO' : 'NO-GO',
      regCodes: uniqueRegCodes,
    });
  };

  const handleGenerateAIExamItems = async () => {
    const targetReg =
      regulations.find((r) => r.id === selectedRegFilter) || regulations[0];
    if (!targetReg) return;

    setIsGenerating(true);
    setErrorMsg(null);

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
          cardCount: 4,
          examCount: 6,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to generate AI exam items.');
      }

      const newQuestions: ExamQuestion[] = (data.examQuestions || []).map(
        (eq: any, idx: number) => ({
          id: `eq-gen-${Date.now()}-${idx}`,
          regulationId: targetReg.id,
          regCode: targetReg.code,
          citation: eq.citation || `${targetReg.code} · Extracted`,
          category: targetReg.category,
          boardTrack: activeTrack,
          type: eq.type === 'scenario' ? 'scenario' : 'mcq',
          question: eq.question,
          options: Array.isArray(eq.options) ? eq.options : [],
          correctIndex:
            typeof eq.correctIndex === 'number' ? eq.correctIndex : 0,
          modelAnswer: eq.modelAnswer || '',
          explanation: eq.explanation || '',
        })
      );

      onAddGeneratedExamQuestions(newQuestions);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to generate new exam questions.');
    } finally {
      setIsGenerating(false);
    }
  };

  const computeCurrentScore = () => {
    if (activeQuestions.length === 0) return 0;
    let total = 0;
    activeQuestions.forEach((q) => {
      if (q.type === 'mcq') {
        if (mcqAnswers[q.id] === q.correctIndex) total += 100;
      } else if (scenarioGrades[q.id]) {
        total += scenarioGrades[q.id].score;
      }
    });
    return Math.round(total / activeQuestions.length);
  };

  const finalScore = computeCurrentScore();

  return (
    <div className="space-y-6">
      {/* Header Control Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-[#121814] border border-[#26312A] rounded-lg p-5">
        <div>
          <p className="text-xs font-mono text-[#D4AF37] tracking-wider">
            DOCTRINAL KNOWLEDGE CHECK & LEADERSHIP SCENARIO EVALUATION
          </p>
          <h1 className="text-2xl font-display font-bold text-[#F1F5F2] mt-0.5">
            Army Board Practice Exam & After Action Review (AAR)
          </h1>
        </div>

        <div className="w-full lg:w-auto flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
          <select
            value={selectedRegFilter}
            onChange={(e) => onSelectRegFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 text-xs bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37] truncate"
          >
            <option value="all">
              All Loaded Regulations ({examQuestions.length} Items)
            </option>
            {regulations.map((reg) => (
              <option key={reg.id} value={reg.id}>
                {reg.code} — {reg.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleGenerateAIExamItems}
            disabled={isGenerating}
            className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#18201B] hover:bg-[#222D26] border border-[#D4AF37]/50 text-[#D4AF37] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
          >
            <span>
              {isGenerating
                ? 'Generating 6 Exam Items...'
                : 'Pull 6 More Exam Items'}
            </span>
          </button>

          {isSubmitted && (
            <button
              type="button"
              onClick={() => {
                setMcqAnswers({});
                setScenarioInputs({});
                setScenarioGrades({});
                setIsSubmitted(false);
              }}
              className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0B0F0C] hover:bg-[#18201B] border border-[#26312A] text-[#F1F5F2] rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset Exam</span>
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-[#DC2626]/15 border border-[#DC2626]/40 rounded-md text-xs text-[#FCA5A5]">
          {errorMsg}
        </div>
      )}

      {/* Two-Column Split: Left 8 Cols Exam Canvas / Right 4 Cols AAR Scorecard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Zone: Exam Questions */}
        <div className="lg:col-span-8 space-y-4">
          {activeQuestions.map((q, index) => {
            const selectedOption = mcqAnswers[q.id];
            const isCorrectMcq = selectedOption === q.correctIndex;
            const scenarioGrade = scenarioGrades[q.id];

            return (
              <div
                key={q.id}
                className="bg-[#121814] border border-[#26312A] rounded-lg p-6 space-y-4"
              >
                {/* Unboxed metadata header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#26312A] text-xs font-mono text-[#94A398]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#D4AF37] font-semibold tabular-nums">
                      QUESTION 0{index + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{q.citation}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {q.type === 'scenario'
                        ? 'Situational Leadership Scenario'
                        : 'Doctrinal Multiple Choice'}
                    </span>
                  </div>

                  {isSubmitted && q.type === 'mcq' && (
                    <span
                      className={`font-semibold ${
                        isCorrectMcq ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {isCorrectMcq ? '● GO (100/100)' : '■ NO-GO (0/100)'}
                    </span>
                  )}

                  {scenarioGrade && (
                    <span
                      className={`font-semibold tabular-nums ${
                        scenarioGrade.isGo ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                      }`}
                    >
                      {scenarioGrade.isGo
                        ? `● BOARD GO (${scenarioGrade.score}/100)`
                        : `■ NO-GO (${scenarioGrade.score}/100)`}
                    </span>
                  )}
                </div>

                <h3 className="text-base sm:text-lg font-medium text-[#F1F5F2] leading-relaxed">
                  {q.question}
                </h3>

                {/* Multiple Choice Options */}
                {q.type === 'mcq' ? (
                  <div className="space-y-2 pt-1">
                    {q.options.map((opt, optIdx) => {
                      const isPicked = selectedOption === optIdx;
                      const isRightOption = q.correctIndex === optIdx;

                      let btnStyle =
                        'bg-[#0B0F0C] border-[#26312A] text-[#F1F5F2] hover:border-[#38473D]';
                      if (isSubmitted) {
                        if (isRightOption) {
                          btnStyle =
                            'bg-[#16A34A]/15 border-[#16A34A] text-[#86EFAC]';
                        } else if (isPicked && !isRightOption) {
                          btnStyle =
                            'bg-[#DC2626]/15 border-[#DC2626] text-[#FCA5A5]';
                        }
                      } else if (isPicked) {
                        btnStyle =
                          'bg-[#18201B] border-[#D4AF37] text-[#F1F5F2]';
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={isSubmitted}
                          onClick={() =>
                            setMcqAnswers((prev) => ({
                              ...prev,
                              [q.id]: optIdx,
                            }))
                          }
                          className={`w-full text-left p-3.5 rounded-md border text-xs sm:text-sm transition-colors flex items-start gap-3 ${btnStyle}`}
                        >
                          <span className="font-mono font-semibold text-[#D4AF37] shrink-0">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          <span className="flex-1">{opt}</span>
                          {isSubmitted && isRightOption && (
                            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
                          )}
                          {isSubmitted && isPicked && !isRightOption && (
                            <XCircle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  /* Leadership Scenario Response Box */
                  <div className="space-y-3 pt-1">
                    <textarea
                      rows={4}
                      disabled={isSubmitted && !!scenarioGrade}
                      value={scenarioInputs[q.id] || ''}
                      onChange={(e) =>
                        setScenarioInputs((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      placeholder='Type your board response (e.g., "Sergeant Major, as the Squad Leader I would immediately...")'
                      className="w-full p-3.5 text-xs sm:text-sm bg-[#0B0F0C] border border-[#26312A] rounded-md text-[#F1F5F2] focus:outline-none focus:border-[#D4AF37]"
                    />
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <span className="text-xs font-mono text-[#94A398]">
                        Board Panel evaluates doctrinal compliance & NCO action steps
                      </span>
                      <button
                        type="button"
                        onClick={() => handleGradeSingleScenario(q)}
                        disabled={
                          gradingScenarioId === q.id ||
                          !scenarioInputs[q.id]?.trim()
                        }
                        className="w-full sm:w-auto flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#18201B] hover:bg-[#222D26] border border-[#D4AF37]/50 text-[#D4AF37] disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
                      >
                        <span>
                          {gradingScenarioId === q.id
                            ? 'Grading Scenario...'
                            : scenarioGrade
                            ? 'Re-Evaluate Scenario'
                            : 'Grade This Scenario'}
                        </span>
                      </button>
                    </div>

                    {scenarioGrade && (
                      <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-2.5 text-xs">
                        <div className="flex items-center justify-between font-mono">
                          <span className="text-[#D4AF37] font-semibold">
                            CSM / BOARD PANEL EVALUATION
                          </span>
                          <span
                            className={`font-semibold tabular-nums ${
                              scenarioGrade.isGo
                                ? 'text-[#86EFAC]'
                                : 'text-[#FCA5A5]'
                            }`}
                          >
                            {scenarioGrade.isGo ? '● GO' : '■ NO-GO'} ·{' '}
                            {scenarioGrade.score}/100
                          </span>
                        </div>
                        <p className="text-[#F1F5F2] leading-relaxed">
                          {scenarioGrade.feedback}
                        </p>
                        {scenarioGrade.strengths && scenarioGrade.strengths.length > 0 && (
                          <div className="pt-2 border-t border-[#26312A]">
                            <p className="font-mono text-[#86EFAC] mb-1">
                              DOCTRINAL STRENGTHS:
                            </p>
                            <ul className="list-disc list-inside text-[#94A398] space-y-1">
                              {scenarioGrade.strengths.map((str, idx) => (
                                <li key={idx}>{str}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {scenarioGrade.improvements && scenarioGrade.improvements.length > 0 && (
                          <div className="pt-2 border-t border-[#26312A]">
                            <p className="font-mono text-[#D97706] mb-1">
                              DOCTRINAL POINTS TO STRENGTHEN:
                            </p>
                            <ul className="list-disc list-inside text-[#94A398] space-y-1">
                              {scenarioGrade.improvements.map((imp, idx) => (
                                <li key={idx}>{imp}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Doctrinal Explanation Reveal */}
                {(isSubmitted || scenarioGrade) && (
                  <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-1.5 text-xs">
                    <p className="font-mono text-[#D4AF37]">
                      OFFICIAL DOCTRINAL STANDARD ({q.citation}):
                    </p>
                    <p className="text-[#F1F5F2] font-medium leading-relaxed">
                      {q.modelAnswer}
                    </p>
                    <p className="text-[#94A398] leading-relaxed pt-1">
                      {q.explanation}
                    </p>
                  </div>
                )}
              </div>
            );
          })}

          {!isSubmitted && activeQuestions.length > 0 && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleSubmitExam}
                disabled={gradingScenarioId !== null}
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 text-xs sm:text-sm font-semibold text-[#0B0F0C] bg-[#D4AF37] hover:bg-[#E5C148] rounded-md transition-colors text-center"
              >
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                <span>
                  {gradingScenarioId
                    ? 'Grading Open Scenarios...'
                    : 'Submit Exam & Generate After Action Review'}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Right Zone: Exam Readiness & After Action Review Log */}
        <div className="lg:col-span-4 bg-[#121814] border border-[#26312A] rounded-lg p-6 space-y-6 sticky top-6">
          <div className="pb-4 border-b border-[#26312A]">
            <p className="text-xs font-mono text-[#D4AF37]">
              AFTER ACTION REVIEW (AAR) TELEMETRY
            </p>
            <h3 className="text-xl font-display font-bold text-[#F1F5F2] mt-1">
              Exam Scoring & Standards
            </h3>
          </div>

          {isSubmitted ? (
            <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-[#94A398]">
                  OVERALL BOARD RATING
                </span>
                <span
                  className={`text-xs font-mono font-semibold ${
                    finalScore >= 75 ? 'text-[#86EFAC]' : 'text-[#FCA5A5]'
                  }`}
                >
                  {finalScore >= 75 ? '● BOARD GO' : '■ NO-GO (RETRAIN)'}
                </span>
              </div>
              <p className="text-4xl font-display font-bold text-[#F1F5F2] tabular-nums">
                {finalScore}%
              </p>
              <p className="text-xs text-[#94A398] leading-relaxed">
                {finalScore >= 75
                  ? 'Sustainment: Candidate demonstrated strong doctrinal command across regulatory citations and NCO scenario application.'
                  : 'Improvement Required: Review the highlighted paragraph citations above and drill the spoken flashcard deck before appearing before the CSM.'}
              </p>
            </div>
          ) : (
            <div className="p-4 bg-[#0B0F0C] border border-[#26312A] rounded-md space-y-2 text-xs text-[#94A398]">
              <p className="font-mono text-[#F1F5F2]">EXAM COMPLETION PROGRESS</p>
              <p className="tabular-nums">
                Multiple Choice Answered: {Object.keys(mcqAnswers).length} /{' '}
                {activeQuestions.filter((q) => q.type === 'mcq').length}
              </p>
              <p className="tabular-nums">
                Leadership Scenarios Drafted:{' '}
                {
                  Object.values(scenarioInputs).filter((v) => v && v.trim())
                    .length
                }{' '}
                / {activeQuestions.filter((q) => q.type === 'scenario').length}
              </p>
            </div>
          )}

          {/* Previous AAR Sessions */}
          <div>
            <h4 className="text-xs font-mono text-[#94A398] mb-3">
              RECENT EXAM AAR LOG ({aarHistory.length})
            </h4>
            {aarHistory.length === 0 ? (
              <p className="text-xs text-[#94A398] p-3 bg-[#0B0F0C] border border-[#26312A] rounded-md">
                Submit your first practice exam to log an After Action Review score.
              </p>
            ) : (
              <div className="space-y-2">
                {aarHistory.slice(0, 6).map((rec) => (
                  <div
                    key={rec.id}
                    className="flex items-center justify-between p-3 bg-[#0B0F0C] border border-[#26312A] rounded-md text-xs font-mono"
                  >
                    <div>
                      <span
                        className={
                          rec.status === 'GO'
                            ? 'text-[#86EFAC] font-semibold'
                            : 'text-[#FCA5A5] font-semibold'
                        }
                      >
                        {rec.status === 'GO' ? '● GO' : '■ NO-GO'}
                      </span>
                      <span className="text-[#94A398] ml-2">
                        {rec.regCodes.slice(0, 2).join(', ')}
                      </span>
                    </div>
                    <div className="tabular-nums text-[#F1F5F2]">
                      {rec.scorePercent}% ({rec.totalQuestions} Qs)
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
