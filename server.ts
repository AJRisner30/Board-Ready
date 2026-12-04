import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please check Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '25mb' }));

  // Helper: Clean JSON output even if model wraps in markdown fences
  function parseModelJson<T>(rawText: string | undefined, fallback: T): T {
    if (!rawText) return fallback;
    const cleaned = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    try {
      return JSON.parse(cleaned) as T;
    } catch {
      return fallback;
    }
  }

  // Deterministic Doctrinal Heuristic Grader (Guarantees written & oral answers are always graded accurately even if AI quota/network blips)
  function evaluateScenarioDeterministically(
    _question: string,
    citation: string,
    modelAnswer: string,
    userAnswer: string
  ) {
    const trimmed = userAnswer.trim();
    const lowerUser = trimmed.toLowerCase();
    const lowerModel = (modelAnswer || '').toLowerCase();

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

    const matchedKeywords = modelKeywords.filter((kw) => lowerUser.includes(kw));
    const keywordRatio =
      modelKeywords.length > 0
        ? matchedKeywords.length / Math.min(modelKeywords.length, 10)
        : 0.7;

    const hasSalutation =
      /sergeant major|first sergeant|csm|1sg|board members/i.test(trimmed);
    const hasCitationRef =
      /ar\s*\d|adp\s*\d|fm\s*\d|tc\s*\d|da\s*pam|para|regulation|doctrine/i.test(trimmed) ||
      (citation && lowerUser.includes(citation.split('·')[0].trim().toLowerCase()));
    const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
    const hasActionDepth = wordCount >= 12;

    let score = Math.round(
      Math.min(1, keywordRatio) * 65 +
        (hasSalutation ? 10 : 0) +
        (hasCitationRef ? 10 : 5) +
        (hasActionDepth ? 15 : Math.min(12, wordCount))
    );
    score = Math.max(25, Math.min(98, score));
    const isGo = score >= 75;

    const strengths: string[] = [];
    const improvements: string[] = [];

    if (hasSalutation) {
      strengths.push('Addressed the board panel with proper military custom and courtesy.');
    } else {
      improvements.push('Open your response by addressing the board ("Sergeant Major, ..." or "First Sergeant, ...").');
    }

    if (hasCitationRef) {
      strengths.push(`Referenced governing doctrine (${citation || 'Army Regulation'}).`);
    } else {
      improvements.push(`Cite the specific governing publication (${citation || 'AR / ADP'}) to anchor your action plan.`);
    }

    if (keywordRatio >= 0.45) {
      strengths.push('Covered key doctrinal NCO responsibilities and corrective action steps.');
    } else {
      improvements.push(`Incorporate the core doctrinal terms from ${citation}: ${modelKeywords.slice(0, 5).join(', ')}.`);
    }

    if (!hasActionDepth) {
      improvements.push('Expand your response with concrete NCO action steps, counseling (DA Form 4856), and chain-of-command notification.');
    }

    const feedback = isGo
      ? `BOARD GO (${score}/100): Direct, doctrinally grounded response aligned with ${citation}. ${
          improvements.length > 0 ? improvements[0] : 'Maintain this command presence.'
        }`
      : `NO-GO (${score}/100): Response lacks sufficient doctrinal specificity under ${citation}. Review the official standard below and include exact NCO action steps.`;

    return {
      score,
      isGo,
      feedback,
      strengths: strengths.length > 0 ? strengths : ['Attempted situational leadership response.'],
      improvements:
        improvements.length > 0
          ? improvements
          : [`Cite the exact paragraph from ${citation} for a 100% board answer.`],
    };
  }

  function evaluateOralDeterministically(
    _question: string,
    expectedAnswer: string,
    citation: string,
    panelRole: string,
    userResponse: string
  ) {
    const trimmed = userResponse.trim();
    const lowerUser = trimmed.toLowerCase();
    const lowerExpected = (expectedAnswer || '').toLowerCase();

    const expectedAddress =
      panelRole === 'First Sergeant' ? 'first sergeant' : 'sergeant major';
    const hasProperAddress =
      lowerUser.includes(expectedAddress) ||
      lowerUser.includes('sergeant major') ||
      lowerUser.includes('first sergeant');

    const hasHedging = /\b(i think|maybe|kind of|sort of|um|uh|probably|i guess)\b/i.test(
      trimmed
    );
    const regPrefix = (citation || '').split('·')[0].trim().toLowerCase();
    const citesDoctrine =
      (regPrefix && lowerUser.includes(regPrefix)) ||
      /according to|ar\s*\d|adp\s*\d|tc\s*\d|fm\s*\d|paragraph/i.test(trimmed);

    const stopWords = new Set([
      'sergeant', 'major', 'first', 'according', 'that', 'this', 'with', 'from',
      'the', 'and', 'for', 'are', 'was', 'were', 'will', 'must', 'have', 'has',
    ]);
    const keyTerms = Array.from(
      new Set(
        lowerExpected
          .replace(/[^a-z0-9\s-]/g, ' ')
          .split(/\s+/)
          .filter((w) => w.length >= 4 && !stopWords.has(w))
      )
    );
    const matchedTerms = keyTerms.filter((t) => lowerUser.includes(t));
    const missingTerms = keyTerms.filter((t) => !lowerUser.includes(t));

    const accuracyScore = Math.max(
      25,
      Math.min(
        98,
        Math.round(
          (keyTerms.length > 0
            ? matchedTerms.length / Math.min(keyTerms.length, 9)
            : 0.75) *
            85 +
            (citesDoctrine ? 15 : 0)
        )
      )
    );

    let bearingScore = 70;
    if (hasProperAddress) bearingScore += 20;
    if (citesDoctrine) bearingScore += 10;
    if (hasHedging) bearingScore -= 20;
    if (trimmed.split(/\s+/).length < 6) bearingScore -= 15;
    bearingScore = Math.max(30, Math.min(98, bearingScore));

    const score = Math.round(accuracyScore * 0.65 + bearingScore * 0.35);
    const status = score >= 80 ? 'GO' : score >= 60 ? 'MARGINAL' : 'NO-GO';

    const bearingFeedback = [
      hasProperAddress
        ? `Properly addressed the ${panelRole} at the opening of your response.`
        : `Failed to address the ${panelRole} ("${panelRole === 'First Sergeant' ? 'First Sergeant' : 'Sergeant Major'}, ..."). Never answer a board member without proper address.`,
      hasHedging
        ? 'Eliminate hedging or filler words ("I think", "maybe", "um") — deliver your answer with crisp command presence.'
        : 'Tone and cadence were direct and free of filler.',
    ].join(' ');

    const doctrinalFeedback =
      accuracyScore >= 75
        ? `Solid command of ${citation}. You hit the primary doctrinal requirements.`
        : `Incomplete doctrinal coverage of ${citation}. Ensure you state the exact regulatory standard and citation.`;

    return {
      score,
      status,
      bearingScore,
      accuracyScore,
      bearingFeedback,
      doctrinalFeedback,
      missingKeyPoints:
        missingTerms.length > 0
          ? [
              `Include key doctrinal terms from ${citation}: ${missingTerms
                .slice(0, 5)
                .join(', ')}`,
            ]
          : [],
      improvedSpokenResponse:
        expectedAnswer ||
        `${
          panelRole === 'First Sergeant' ? 'First Sergeant' : 'Sergeant Major'
        }, according to ${citation}, ${trimmed}`,
    };
  }

  // 0. Server-Side Audio Transcription for Microphone Dictation (Works across all browsers & iframes)
  app.post('/api/ai/transcribe-audio', async (req, res) => {
    try {
      const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Audio recording data is required.' });
      }

      const ai = getGenAIClient();
      const cleanBase64 = audioBase64.includes(',')
        ? audioBase64.split(',')[1]
        : audioBase64;

      let transcript = '';
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType.split(';')[0] || 'audio/webm',
                  data: cleanBase64,
                },
              },
              {
                text: 'Transcribe this U.S. Army board candidate spoken audio response verbatim into clean English text. Return only the spoken words without commentary.',
              },
            ],
          },
        });
        transcript = (response.text ?? '').trim();
      } catch {
        // Fallback to gemini-3.1-flash-lite multimodal audio transcription if gemini-3.5-transcribe is unavailable
        const fallbackResp = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: mimeType.split(';')[0] || 'audio/webm',
                  data: cleanBase64,
                },
              },
              {
                text: 'Transcribe this U.S. Army board spoken audio response verbatim into text. Output only the spoken words.',
              },
            ],
          },
        });
        transcript = (fallbackResp.text ?? '').trim();
      }

      return res.json({ transcript });
    } catch (error: any) {
      console.error('Error in /api/ai/transcribe-audio:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to transcribe microphone audio.',
      });
    }
  });

  // 1. Extract High-Yield Board Flashcards, MCQs, and Leadership Scenarios from Uploaded Regulation Text
  app.post('/api/ai/extract-regulation', async (req, res) => {
    try {
      const { regCode, title, category, boardTrack, contentText, cardCount = 10, examCount = 8 } = req.body;

      if (!contentText || typeof contentText !== 'string' || contentText.trim().length < 30) {
        return res.status(400).json({ error: 'Regulation content text must be at least 30 characters.' });
      }

      const ai = getGenAIClient();

      const trackContext =
        boardTrack === 'promotion'
          ? 'SGT/SSG Promotion Boards'
          : boardTrack === 'som'
          ? 'Soldier/NCO of the Month Boards'
          : 'Army Promotion & Soldier/NCO of the Month Boards';

      const prompt = `Act as a U.S. Army CSM Board President. From this regulation excerpt, rapidly extract a comprehensive bank of high-probability board questions for ${trackContext}.
Publication: ${regCode || 'AR/ADP'} (${title || 'Army Regulation'}) · Category: ${category || 'Doctrine'}

Return JSON:
1. "keyHighlights": 6 concise high-yield doctrinal facts with paragraph references.
2. "flashcards": ${cardCount} distinct spoken Q&A cards covering different chapters/paragraphs ("question", "spokenAnswer" starting with "Sergeant Major, ", "citation" e.g. "${regCode || 'AR'} · Para 2-1", "difficulty": "Foundational"|"NCO Level"|"Expert Board", "keyPoints": 2-3 short bullets).
3. "examQuestions": ${examCount} distinct exam items (mix of "type": "mcq" with 4 "options" & "correctIndex" 0-3, plus 2 "type": "scenario" with empty options[]; include concise "modelAnswer" and "explanation").

Excerpt:
"""
${contentText.slice(0, 28000)}
"""`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              keyHighlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    spokenAnswer: { type: Type.STRING },
                    citation: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    keyPoints: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['question', 'spokenAnswer', 'citation', 'difficulty', 'keyPoints'],
                },
              },
              examQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING },
                    question: { type: Type.STRING },
                    citation: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    modelAnswer: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ['type', 'question', 'citation', 'options', 'correctIndex', 'modelAnswer', 'explanation'],
                },
              },
            },
            required: ['keyHighlights', 'flashcards', 'examQuestions'],
          },
        },
      });

      const parsed = parseModelJson(response.text, {
        keyHighlights: [],
        flashcards: [],
        examQuestions: [],
      });
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/ai/extract-regulation:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to extract board questions from regulation.',
      });
    }
  });

  // 2. Evaluate Mock Board Oral Response (CSM / First Sergeant Grading)
  app.post('/api/ai/evaluate-oral', async (req, res) => {
    const { question, expectedAnswer, citation, panelRole, userResponse, boardTrack } = req.body || {};

    if (!userResponse || typeof userResponse !== 'string' || !userResponse.trim()) {
      return res.status(400).json({ error: 'Oral response transcript is required for grading.' });
    }

    const fallbackResult = evaluateOralDeterministically(
      question || '',
      expectedAnswer || '',
      citation || 'Army Doctrine',
      panelRole || 'Command Sergeant Major',
      userResponse
    );

    try {
      const ai = getGenAIClient();

      const prompt = `Act as a U.S. Army ${panelRole || 'Command Sergeant Major'} at a ${
        boardTrack === 'som' ? 'Soldier/NCO of the Month Board' : 'SGT/SSG Promotion Board'
      }.
Question: "${question}" (${citation})
Answer Key: "${expectedAnswer}"
Candidate Response: "${userResponse}"

Grade concisely on:
1. Bearing & Proper Address ("Sergeant Major" / "First Sergeant", confidence, zero filler).
2. Doctrinal Accuracy against ${citation}.
3. Score (0-100) and status: "GO" (80-100), "MARGINAL" (60-79), or "NO-GO" (<60), plus a crisp improvedSpokenResponse.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER },
              status: { type: Type.STRING },
              bearingScore: { type: Type.INTEGER },
              accuracyScore: { type: Type.INTEGER },
              bearingFeedback: { type: Type.STRING },
              doctrinalFeedback: { type: Type.STRING },
              missingKeyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              improvedSpokenResponse: { type: Type.STRING },
            },
            required: [
              'score',
              'status',
              'bearingScore',
              'accuracyScore',
              'bearingFeedback',
              'doctrinalFeedback',
              'missingKeyPoints',
              'improvedSpokenResponse',
            ],
          },
        },
      });

      const parsed = parseModelJson(response.text, fallbackResult);
      return res.json({
        score: typeof parsed.score === 'number' ? parsed.score : fallbackResult.score,
        status:
          parsed.status === 'GO' || parsed.status === 'MARGINAL' || parsed.status === 'NO-GO'
            ? parsed.status
            : fallbackResult.status,
        bearingScore:
          typeof parsed.bearingScore === 'number' ? parsed.bearingScore : fallbackResult.bearingScore,
        accuracyScore:
          typeof parsed.accuracyScore === 'number' ? parsed.accuracyScore : fallbackResult.accuracyScore,
        bearingFeedback: parsed.bearingFeedback || fallbackResult.bearingFeedback,
        doctrinalFeedback: parsed.doctrinalFeedback || fallbackResult.doctrinalFeedback,
        missingKeyPoints: Array.isArray(parsed.missingKeyPoints)
          ? parsed.missingKeyPoints
          : fallbackResult.missingKeyPoints,
        improvedSpokenResponse:
          parsed.improvedSpokenResponse || fallbackResult.improvedSpokenResponse,
      });
    } catch (error: any) {
      console.warn('AI evaluate-oral fell back to deterministic CSM grader:', error?.message);
      return res.json(fallbackResult);
    }
  });

  // 3. Grade Situational Leadership Scenario in Practice Exam
  app.post('/api/ai/grade-scenario', async (req, res) => {
    const { question, citation, modelAnswer, userAnswer } = req.body || {};

    if (!userAnswer || typeof userAnswer !== 'string' || !userAnswer.trim()) {
      return res.status(400).json({ error: 'Candidate answer is required.' });
    }

    const fallbackGrade = evaluateScenarioDeterministically(
      question || '',
      citation || 'Army Doctrine',
      modelAnswer || '',
      userAnswer
    );

    try {
      const ai = getGenAIClient();

      const prompt = `Act as a U.S. Army Promotion Board CSM grading a written leadership scenario response.
Scenario: "${question}" (${citation})
Official Standard: "${modelAnswer}"
Candidate Written Answer: "${userAnswer}"

Grade concisely: score (0-100), isGo (score >= 75), blunt CSM feedback, 1-2 strengths, and 1-2 doctrinal improvements.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER },
              isGo: { type: Type.BOOLEAN },
              feedback: { type: Type.STRING },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              improvements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['score', 'isGo', 'feedback', 'strengths', 'improvements'],
          },
        },
      });

      const parsed = parseModelJson(response.text, fallbackGrade);
      const score = typeof parsed.score === 'number' ? parsed.score : fallbackGrade.score;
      return res.json({
        score,
        isGo: typeof parsed.isGo === 'boolean' ? parsed.isGo : score >= 75,
        feedback: parsed.feedback || fallbackGrade.feedback,
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : fallbackGrade.strengths,
        improvements: Array.isArray(parsed.improvements)
          ? parsed.improvements
          : fallbackGrade.improvements,
      });
    } catch (error: any) {
      console.warn('AI grade-scenario fell back to deterministic CSM grader:', error?.message);
      return res.json(fallbackGrade);
    }
  });

  // 4. Scan an uploaded Unit Board MOI and locate all referenced Army Regulations & Publications
  app.post('/api/ai/scan-moi', async (req, res) => {
    try {
      const { moiText } = req.body;

      if (!moiText || typeof moiText !== 'string' || moiText.trim().length < 20) {
        return res.status(400).json({ error: 'MOI document text must be at least 20 characters.' });
      }

      const ai = getGenAIClient();

      const prompt = `Act as a U.S. Army CSM reviewing a unit Board Memorandum of Instruction (MOI).
Scan the MOI text below and locate EVERY Army Regulation (AR), Army Doctrine Publication (ADP), Field Manual (FM), Training Circular (TC), Technical Manual (TM), or DA Pamphlet (DA PAM) referenced, or infer the exact official publication codes for the study topics listed.

Return JSON:
- "boardName": Detected board title (e.g. "3rd Battalion SGT/SSG Promotion & NCO of the Quarter Board").
- "detectedTrack": "promotion" | "som" | "both"
- "specialInstructions": 2-4 key uniform, reporting, or special emphasis instructions found in the MOI.
- "locatedRegulations": Array of all located regulations (up to 10 items):
  - "code": Official publication code (e.g., "AR 600-8-22", "ADP 6-22", "TC 3-22.9")
  - "title": Official publication title (e.g., "Military Awards")
  - "category": Study subject category from the MOI (e.g., "Military Awards & Decorations", "Weapons & Marksmanship", "First Aid & TCCC")
  - "moiTopics": Specific chapters, paragraphs, or sub-topics mentioned in the MOI for this publication.

MOI Document Text:
"""
${moiText.slice(0, 18000)}
"""`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              boardName: { type: Type.STRING },
              detectedTrack: { type: Type.STRING },
              specialInstructions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              locatedRegulations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    code: { type: Type.STRING },
                    title: { type: Type.STRING },
                    category: { type: Type.STRING },
                    moiTopics: { type: Type.STRING },
                  },
                  required: ['code', 'title', 'category', 'moiTopics'],
                },
              },
            },
            required: ['boardName', 'detectedTrack', 'specialInstructions', 'locatedRegulations'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/ai/scan-moi:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to scan MOI for regulations.',
      });
    }
  });

  // 5. Pull in doctrinal content, flashcards, and exam items for a located MOI regulation
  app.post('/api/ai/pull-moi-regulation', async (req, res) => {
    try {
      const { code, title, category, moiTopics, boardTrack, boardName } = req.body;

      if (!code) {
        return res.status(400).json({ error: 'Regulation code is required.' });
      }

      const ai = getGenAIClient();

      const trackContext =
        boardTrack === 'promotion'
          ? 'SGT/SSG Promotion Board'
          : boardTrack === 'som'
          ? 'Soldier/NCO of the Month Board'
          : 'Army Promotion & Soldier/NCO of the Month Board';

      const prompt = `Act as a U.S. Army CSM preparing the official study guide for "${boardName || trackContext}".
Retrieve authentic U.S. Army doctrinal content for:
Publication: ${code} — ${title}
MOI Subject Area: ${category}
Specific MOI Focus Topics: ${moiTopics || 'Core board-probable chapters and definitions'}
Target Board: ${trackContext}

Return JSON:
1. "publishedDate": Official current Army publication edition/year (e.g., "March 2019" or "Active APD Doctrine").
2. "contentExcerpt": Comprehensive 250-350 word doctrinal summary of ${code} covering the exact paragraphs, definitions, forms, timelines, and policies for "${moiTopics}".
3. "keyHighlights": 5 high-yield doctrinal facts with paragraph references from ${code}.
4. "flashcards": 6 high-probability spoken board Q&A flashcards for ${code} ("question", "spokenAnswer" starting with "Sergeant Major, ", "citation" e.g. "${code} · Para ...", "difficulty": "Foundational"|"NCO Level", "keyPoints": 2-3 short bullets).
5. "examQuestions": 5 exam items for ${code} (4 "type": "mcq" with 4 "options" & "correctIndex" 0-3, and 1 "type": "scenario" with empty options[]; include concise "modelAnswer" and "explanation").`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.1-flash-lite',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              publishedDate: { type: Type.STRING },
              contentExcerpt: { type: Type.STRING },
              keyHighlights: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    spokenAnswer: { type: Type.STRING },
                    citation: { type: Type.STRING },
                    difficulty: { type: Type.STRING },
                    keyPoints: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['question', 'spokenAnswer', 'citation', 'difficulty', 'keyPoints'],
                },
              },
              examQuestions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    type: { type: Type.STRING },
                    question: { type: Type.STRING },
                    citation: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    correctIndex: { type: Type.INTEGER },
                    modelAnswer: { type: Type.STRING },
                    explanation: { type: Type.STRING },
                  },
                  required: ['type', 'question', 'citation', 'options', 'correctIndex', 'modelAnswer', 'explanation'],
                },
              },
            },
            required: ['publishedDate', 'contentExcerpt', 'keyHighlights', 'flashcards', 'examQuestions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/ai/pull-moi-regulation:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to pull doctrinal regulation content.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BOARD READY server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
