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

  app.use(express.json({ limit: '15mb' }));

  // Android Trusted Web Activity (TWA) / PWABuilder Digital Asset Links state
  let androidAssetLinks = [
    {
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'com.boardready.army',
        sha256_cert_fingerprints: [
          'FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C',
        ],
      },
    },
  ];

  app.get('/.well-known/assetlinks.json', (_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    return res.json(androidAssetLinks);
  });

  app.post('/api/pwa/assetlinks', (req, res) => {
    const { packageName, sha256Fingerprint } = req.body || {};
    if (packageName && sha256Fingerprint) {
      androidAssetLinks = [
        {
          relation: ['delegate_permission/common.handle_all_urls'],
          target: {
            namespace: 'android_app',
            package_name: String(packageName).trim(),
            sha256_cert_fingerprints: [String(sha256Fingerprint).trim()],
          },
        },
      ];
    }
    return res.json({ ok: true, assetLinks: androidAssetLinks });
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

      const parsed = JSON.parse((response.text ?? '{}').trim());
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
    try {
      const { question, expectedAnswer, citation, panelRole, userResponse, boardTrack } = req.body;

      if (!userResponse || typeof userResponse !== 'string' || !userResponse.trim()) {
        return res.status(400).json({ error: 'Oral response transcript is required for grading.' });
      }

      const ai = getGenAIClient();

      const prompt = `Act as a U.S. Army ${panelRole || 'Command Sergeant Major'} at a ${
        boardTrack === 'som' ? 'Soldier/NCO of the Month Board' : 'SGT/SSG Promotion Board'
      }.
Question: "${question}" (${citation})
Answer Key: "${expectedAnswer}"
Candidate Response: "${userResponse}"

Grade concisely on:
1. Bearing & Proper Address ("Sergeant Major" / "First Sergeant", confidence).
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

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/ai/evaluate-oral:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to evaluate oral board response.',
      });
    }
  });

  // 3. Grade Situational Leadership Scenario in Practice Exam
  app.post('/api/ai/grade-scenario', async (req, res) => {
    try {
      const { question, citation, modelAnswer, userAnswer } = req.body;

      if (!userAnswer || typeof userAnswer !== 'string') {
        return res.status(400).json({ error: 'Candidate answer is required.' });
      }

      const ai = getGenAIClient();

      const prompt = `Act as a U.S. Army Promotion Board grading a leadership scenario.
Scenario: "${question}" (${citation})
Standard: "${modelAnswer}"
Candidate Answer: "${userAnswer}"

Grade concisely: score (0-100), isGo (score >= 75), short feedback, 1-2 strengths, and 1-2 improvements.`;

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

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json(parsed);
    } catch (error: any) {
      console.error('Error in /api/ai/grade-scenario:', error);
      return res.status(500).json({
        error: error?.message || 'Failed to grade scenario response.',
      });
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
