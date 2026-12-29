import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction =
  process.env.NODE_ENV === 'production' ||
  process.env.npm_lifecycle_event === 'start';

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

app.get('/api/health', (_req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  res.json({
    ok: true,
    geminiConfigured: Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY'),
  });
});

app.post('/api/gemini/evaluate-answer', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets, or switch to manual rubric grading.',
      code: 'GEMINI_NOT_CONFIGURED',
    });
    return;
  }

  const question = clampString(req.body?.question, 1000);
  const answer = clampString(req.body?.answer, 4000);
  const rubric = clampString(req.body?.rubric, 1500);
  const rawMaxMarks = Number(req.body?.maxMarks);
  const maxMarks = Number.isFinite(rawMaxMarks) && rawMaxMarks >= 1 && rawMaxMarks <= 50 ? Math.round(rawMaxMarks) : 10;

  if (!question || !answer) {
    res.status(400).json({ error: 'Both question and candidate answer are required.' });
    return;
  }

  try {
    const prompt = [
      `Evaluate the following short-answer certification exam response fairly and constructively.`,
      `Question: ${question}`,
      `Grading Rubric: ${rubric || 'Assess technical correctness, relevance, key concept coverage, clarity, and completeness.'}`,
      `Maximum Marks: ${maxMarks}`,
      `Candidate Answer: ${answer}`,
      `Score each of the 5 criteria from 0 to 10 (integer), compute a fair overall marksObtained between 0 and ${maxMarks} (can be decimal to .5), provide concise technical feedback, and list 2-3 specific improvements.`,
    ].join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction:
        'You are an impartial university examiner evaluating technical web development exam answers. Be accurate, encouraging, and concise. Never penalize minor phrasing differences if the core concept is correct.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            marksObtained: { type: 'number', description: 'Marks awarded between 0 and maximum marks' },
            criteria: {
              type: 'object',
              properties: {
                correctness: { type: 'integer', description: '0-10 score' },
                relevance: { type: 'integer', description: '0-10 score' },
                coverage: { type: 'integer', description: '0-10 score' },
                clarity: { type: 'integer', description: '0-10 score' },
                completeness: { type: 'integer', description: '0-10 score' },
              },
              required: ['correctness', 'relevance', 'coverage', 'clarity', 'completeness'],
            },
            feedback: { type: 'string', description: 'Constructive evaluation summary in 2-3 sentences' },
            improvements: {
              type: 'array',
              items: { type: 'string' },
              description: '2-3 specific actionable suggestions for improvement',
            },
          },
          required: ['marksObtained', 'criteria', 'feedback', 'improvements'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty evaluation response.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    const boundedMarks = Math.max(0, Math.min(maxMarks, Math.round(Number(parsed.marksObtained) * 2) / 2));

    res.json({
      marksObtained: Number.isFinite(boundedMarks) ? boundedMarks : 0,
      maxMarks,
      criteria: {
        correctness: Math.max(0, Math.min(10, Number(parsed.criteria?.correctness) || 0)),
        relevance: Math.max(0, Math.min(10, Number(parsed.criteria?.relevance) || 0)),
        coverage: Math.max(0, Math.min(10, Number(parsed.criteria?.coverage) || 0)),
        clarity: Math.max(0, Math.min(10, Number(parsed.criteria?.clarity) || 0)),
        completeness: Math.max(0, Math.min(10, Number(parsed.criteria?.completeness) || 0)),
      },
      feedback: typeof parsed.feedback === 'string' ? parsed.feedback.slice(0, 1000) : 'Evaluation complete.',
      improvements: Array.isArray(parsed.improvements)
        ? parsed.improvements.slice(0, 4).map((s: unknown) => clampString(s, 300)).filter(Boolean)
        : [],
      isAiGenerated: true,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini evaluation request failed.';
    res.status(502).json({ error: message });
  }
});

app.post('/api/gemini/summarize-proctoring', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      code: 'GEMINI_NOT_CONFIGURED',
    });
    return;
  }

  const candidateName = clampString(req.body?.candidateName, 120) || 'Candidate';
  const examTitle = clampString(req.body?.examTitle, 180) || 'Certification Examination';
  const rawEvents = Array.isArray(req.body?.events) ? req.body.events.slice(0, 40) : [];

  const sanitizedEvents = rawEvents.map((ev: Record<string, unknown>) => ({
    type: clampString(ev?.type, 60),
    severity: clampString(ev?.severity, 20),
    description: clampString(ev?.description, 300),
    candidateExplanation: clampString(ev?.candidateExplanation, 400),
    occurredAt: clampString(ev?.occurredAt, 50),
    isSimulated: Boolean(ev?.isSimulated),
  }));

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Summarize the following proctoring event metadata for a human examiner reviewing ${candidateName}'s attempt on "${examTitle}". Events: ${JSON.stringify(sanitizedEvents)}`,
      system_instruction:
        'You are an ethical examination integrity assistant writing neutral briefing notes for human reviewers. Strictly emphasize that automated signals are NOT proof of misconduct and NEVER recommend automatic failure or disqualification. Highlight patterns, candidate explanations, and what the human reviewer should verify calmly in 3-4 concise sentences.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: 'Neutral 3-4 sentence overview for the human reviewer' },
            recommendedFocus: { type: 'string', description: 'Specific metadata or explanations worth checking' },
          },
          required: ['summary', 'recommendedFocus'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty proctoring summary.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({
      summary: clampString(parsed.summary, 1200),
      recommendedFocus: clampString(parsed.recommendedFocus, 600),
      isAiGenerated: true,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini proctoring summary failed.';
    res.status(502).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillCertify server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkillCertify server:', err);
  process.exit(1);
});
