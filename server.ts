import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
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

function parseModelJson<T>(rawText: string | undefined): T {
  const cleaned = (rawText ?? '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error('AI model returned an empty response. Please try again.');
  }
  return JSON.parse(cleaned) as T;
}

async function withRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: any) {
      lastError = err;
      const status = err?.status || err?.code;
      // Do not retry auth or invalid argument errors
      if (status === 400 || status === 401 || status === 403 || status === 404) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function formatApiError(error: any, defaultMsg: string): { status: number; message: string } {
  const rawMessage = String(error?.message || defaultMsg);
  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Gemini API key is invalid or unauthorized. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || error?.status === 429) {
    return {
      status: 429,
      message: 'API rate limit reached. Please wait a few seconds and try again.',
    };
  }
  return {
    status: 500,
    message: rawMessage || defaultMsg,
  };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    return res.json({ ok: true, service: 'board-ready' });
  });

  // 0. Server-Side Audio Transcription for Microphone Dictation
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
      const normalizedMime = String(mimeType).split(';')[0] || 'audio/webm';

      let transcript = '';
      try {
        const response = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-3.5-transcribe',
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: cleanBase64,
                  },
                },
                {
                  text: 'Transcribe this U.S. Army board candidate spoken audio response verbatim into clean English text. Return only the spoken words without commentary.',
                },
              ],
            },
          })
        );
        transcript = (response.text ?? '').trim();
      } catch {
        const fallbackResp = await withRetry(() =>
          ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: normalizedMime,
                    data: cleanBase64,
                  },
                },
                {
                  text: 'Transcribe this U.S. Army board spoken audio response verbatim into text. Output only the spoken words.',
                },
              ],
            },
          })
        );
        transcript = (fallbackResp.text ?? '').trim();
      }

      return res.json({ transcript });
    } catch (error: any) {
      console.error('Error in /api/ai/transcribe-audio:', error);
      const { status, message } = formatApiError(error, 'Failed to transcribe microphone audio.');
      return res.status(status).json({ error: message });
    }
  });

  // 1. Extract High-Yield Board Flashcards, MCQs, and Leadership Scenarios from Uploaded Regulation Text
  app.post('/api/ai/extract-regulation', async (req, res) => {
    try {
      const {
        regCode,
        title,
        category,
        boardTrack,
        contentText,
        cardCount = 10,
        examCount = 8,
      } = req.body || {};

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

      const response = await withRetry(() =>
        ai.models.generateContent({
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
                    required: [
                      'type',
                      'question',
                      'citation',
                      'options',
                      'correctIndex',
                      'modelAnswer',
                      'explanation',
                    ],
                  },
                },
              },
              required: ['keyHighlights', 'flashcards', 'examQuestions'],
            },
          },
        })
      );

      const parsed = parseModelJson<Record<string, unknown>>(response.text);
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/ai/extract-regulation:', error);
      const { status, message } = formatApiError(
        error,
        'Failed to extract board questions from regulation.'
      );
      return res.status(status).json({ error: message });
    }
  });

  // 2. Evaluate Mock Board Oral/Written Response (CSM / First Sergeant Grading)
  app.post('/api/ai/evaluate-oral', async (req, res) => {
    try {
      const { question, expectedAnswer, citation, panelRole, userResponse, boardTrack } =
        req.body || {};

      if (!userResponse || typeof userResponse !== 'string' || !userResponse.trim()) {
        return res.status(400).json({ error: 'Response text is required for grading.' });
      }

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

      const response = await withRetry(() =>
        ai.models.generateContent({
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
        })
      );

      const parsed = parseModelJson<any>(response.text);
      const score = typeof parsed.score === 'number' ? Math.max(0, Math.min(100, parsed.score)) : 0;
      const status =
        parsed.status === 'GO' || parsed.status === 'MARGINAL' || parsed.status === 'NO-GO'
          ? parsed.status
          : score >= 80
          ? 'GO'
          : score >= 60
          ? 'MARGINAL'
          : 'NO-GO';

      return res.json({
        score,
        status,
        bearingScore:
          typeof parsed.bearingScore === 'number' ? parsed.bearingScore : score,
        accuracyScore:
          typeof parsed.accuracyScore === 'number' ? parsed.accuracyScore : score,
        bearingFeedback: parsed.bearingFeedback || 'Reviewed military bearing and board address.',
        doctrinalFeedback: parsed.doctrinalFeedback || `Evaluated against ${citation || 'Army doctrine'}.`,
        missingKeyPoints: Array.isArray(parsed.missingKeyPoints) ? parsed.missingKeyPoints : [],
        improvedSpokenResponse: parsed.improvedSpokenResponse || expectedAnswer || '',
      });
    } catch (error: any) {
      console.error('Error in /api/ai/evaluate-oral:', error);
      const { status, message } = formatApiError(error, 'Failed to evaluate board response.');
      return res.status(status).json({ error: message });
    }
  });

  // 3. Grade Situational Leadership Scenario in Practice Exam
  app.post('/api/ai/grade-scenario', async (req, res) => {
    try {
      const { question, citation, modelAnswer, userAnswer } = req.body || {};

      if (!userAnswer || typeof userAnswer !== 'string' || !userAnswer.trim()) {
        return res.status(400).json({ error: 'Candidate answer is required.' });
      }

      const ai = getGenAIClient();

      const prompt = `Act as a U.S. Army Promotion Board CSM grading a written leadership scenario response.
Scenario: "${question}" (${citation})
Official Standard: "${modelAnswer}"
Candidate Written Answer: "${userAnswer}"

Grade concisely: score (0-100), isGo (score >= 75), blunt CSM feedback, 1-2 strengths, and 1-2 doctrinal improvements.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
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
        })
      );

      const parsed = parseModelJson<any>(response.text);
      const score = typeof parsed.score === 'number' ? Math.max(0, Math.min(100, parsed.score)) : 0;
      return res.json({
        score,
        isGo: typeof parsed.isGo === 'boolean' ? parsed.isGo : score >= 75,
        feedback: parsed.feedback || `Evaluated against ${citation || 'Army doctrine'}.`,
        strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
        improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
      });
    } catch (error: any) {
      console.error('Error in /api/ai/grade-scenario:', error);
      const { status, message } = formatApiError(error, 'Failed to grade scenario response.');
      return res.status(status).json({ error: message });
    }
  });

  // 4. Scan an uploaded Unit Board MOI and locate all referenced Army Regulations & Publications
  app.post('/api/ai/scan-moi', async (req, res) => {
    try {
      const { moiText } = req.body || {};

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

      const response = await withRetry(() =>
        ai.models.generateContent({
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
        })
      );

      const parsed = parseModelJson<Record<string, unknown>>(response.text);
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/ai/scan-moi:', error);
      const { status, message } = formatApiError(error, 'Failed to scan MOI for regulations.');
      return res.status(status).json({ error: message });
    }
  });

  // 5. Pull in doctrinal content, flashcards, and exam items for a located MOI regulation
  app.post('/api/ai/pull-moi-regulation', async (req, res) => {
    try {
      const { code, title, category, moiTopics, boardTrack, boardName } = req.body || {};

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

      const response = await withRetry(() =>
        ai.models.generateContent({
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
                    required: [
                      'type',
                      'question',
                      'citation',
                      'options',
                      'correctIndex',
                      'modelAnswer',
                      'explanation',
                    ],
                  },
                },
              },
              required: [
                'publishedDate',
                'contentExcerpt',
                'keyHighlights',
                'flashcards',
                'examQuestions',
              ],
            },
          },
        })
      );

      const parsed = parseModelJson<Record<string, unknown>>(response.text);
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/ai/pull-moi-regulation:', error);
      const { status, message } = formatApiError(
        error,
        'Failed to pull doctrinal regulation content.'
      );
      return res.status(status).json({ error: message });
    }
  });

  // Always return JSON for unknown /api/* routes (never empty body or HTML)
  app.all('/api/*', (req, res) => {
    return res.status(404).json({ error: `Unknown API endpoint: ${req.method} ${req.originalUrl}` });
  });

  // Global Express JSON error middleware (catches malformed JSON payloads, payload-too-large, etc.)
  app.use((err: any, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const status = typeof err?.status === 'number' ? err.status : 500;
      return res.status(status).json({
        error: err?.message || 'Unexpected server error while processing request.',
      });
    }
    return next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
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
