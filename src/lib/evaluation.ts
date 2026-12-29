import { ExamAnswerMap, Question, QuestionEvaluation } from '../types';

export function evaluateObjectiveQuestion(
  question: Question,
  rawAnswer: number[] | string | undefined
): QuestionEvaluation {
  const selected = Array.isArray(rawAnswer) ? [...rawAnswer].sort((a, b) => a - b) : [];
  const expected = [...(question.correctAnswers ?? [])].sort((a, b) => a - b);

  const isExact =
    selected.length === expected.length && selected.every((v, idx) => v === expected[idx]);

  let marks = 0;
  if (isExact) {
    marks = question.maxMarks;
  } else if (question.type === 'multi' && selected.length > 0 && expected.length > 0) {
    const correctSelected = selected.filter((v) => expected.includes(v)).length;
    const wrongSelected = selected.filter((v) => !expected.includes(v)).length;
    const ratio = Math.max(0, (correctSelected - wrongSelected * 0.5) / expected.length);
    marks = Math.round(ratio * question.maxMarks * 2) / 2;
  }

  return {
    questionId: question.id,
    marksObtained: marks,
    maxMarks: question.maxMarks,
    isCorrect: isExact,
    feedback: isExact
      ? 'Correct answer matching the official answer key.'
      : selected.length === 0
        ? 'No answer selected.'
        : 'Does not fully match the expected answer key.',
    improvements: isExact
      ? []
      : [`Review ${question.topic} fundamentals related to this concept.`],
    evaluatedBy: 'deterministic',
  };
}

export function evaluateShortAnswerDemoFallback(
  question: Question,
  rawAnswer: string
): QuestionEvaluation {
  const text = rawAnswer.trim();
  if (!text) {
    return {
      questionId: question.id,
      marksObtained: 0,
      maxMarks: question.maxMarks,
      criteria: { correctness: 0, relevance: 0, coverage: 0, clarity: 0, completeness: 0 },
      feedback: 'No written response submitted for this question.',
      improvements: ['Provide a concise explanation addressing the prompt criteria.'],
      evaluatedBy: 'rubric_demo',
    };
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  const keywordsMap: Record<string, string[]> = {
    HTML: ['semantic', 'label', 'aria', 'alt', 'accessibility', 'defer', 'form'],
    CSS: ['flex', 'grid', 'box', 'transform', 'opacity', 'specificity'],
    JavaScript: ['debounce', 'throttle', 'delay', 'interval', 'scroll', 'search', 'resize', 'timeout', 'event'],
    React: ['state', 'context', 'lift', 'parent', 'sibling', 'render', 'memo', 'prop', 'drill'],
    Databases: ['sql', 'nosql', 'schema', 'table', 'document', 'join', 'acid', 'scale', 'relation', 'json'],
  };

  const lower = text.toLowerCase();
  const topicKeywords = keywordsMap[question.topic] ?? [];
  const hits = topicKeywords.filter((kw) => lower.includes(kw)).length;

  const coverage = Math.min(10, Math.max(4, Math.round(hits * 2 + (wordCount >= 18 ? 2 : 0))));
  const correctness = Math.min(10, Math.max(5, Math.round(coverage * 0.95)));
  const relevance = Math.min(10, Math.max(5, hits >= 2 ? 9 : 6));
  const clarity = Math.min(10, wordCount >= 15 ? 8 : 6);
  const completeness = Math.min(10, wordCount >= 30 ? 8 : wordCount >= 15 ? 7 : 5);

  const avg = (correctness + relevance + coverage + clarity + completeness) / 5;
  const marks = Math.round(((avg / 10) * question.maxMarks) * 2) / 2;

  return {
    questionId: question.id,
    marksObtained: Math.min(question.maxMarks, marks),
    maxMarks: question.maxMarks,
    criteria: { correctness, relevance, coverage, clarity, completeness },
    feedback: `Preliminary rubric estimate (simulated offline mode): Your response includes ${hits} key ${question.topic} concept(s) across ${wordCount} words. An examiner may adjust this score after review.`,
    improvements: [
      hits < 3 ? `Include additional core ${question.topic} terminology and concrete examples.` : 'Consider adding brief edge-case or trade-off details for full credit.',
      wordCount < 25 ? 'Expand your explanation to ensure complete coverage of every part of the prompt.' : 'Keep technical phrasing tight and structured.',
    ],
    evaluatedBy: 'rubric_demo',
  };
}

export async function evaluateShortAnswerWithGemini(
  question: Question,
  answerText: string
): Promise<{ evaluation: QuestionEvaluation; notice?: string }> {
  if (!answerText.trim()) {
    return {
      evaluation: evaluateShortAnswerDemoFallback(question, answerText),
    };
  }

  try {
    const res = await fetch('/api/gemini/evaluate-answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: question.prompt,
        answer: answerText,
        rubric: question.rubric,
        maxMarks: question.maxMarks,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const fallback = evaluateShortAnswerDemoFallback(question, answerText);
      return {
        evaluation: fallback,
        notice: errData.error || 'Gemini evaluation unavailable; applied labeled rubric estimate.',
      };
    }

    const data = await res.json();
    return {
      evaluation: {
        questionId: question.id,
        marksObtained: data.marksObtained,
        maxMarks: question.maxMarks,
        criteria: data.criteria,
        feedback: data.feedback,
        improvements: data.improvements ?? [],
        evaluatedBy: 'gemini',
      },
    };
  } catch {
    return {
      evaluation: evaluateShortAnswerDemoFallback(question, answerText),
      notice: 'Network unavailable; applied labeled offline rubric estimate pending examiner review.',
    };
  }
}

export async function scoreAttempt(
  questions: Question[],
  answers: ExamAnswerMap
): Promise<{
  evaluations: Record<string, QuestionEvaluation>;
  totalMarks: number;
  obtainedMarks: number;
  percentage: number;
  notices: string[];
}> {
  const evaluations: Record<string, QuestionEvaluation> = {};
  const notices: string[] = [];
  let totalMarks = 0;
  let obtainedMarks = 0;

  for (const q of questions) {
    totalMarks += q.maxMarks;
    if (q.type === 'short') {
      const text = typeof answers[q.id] === 'string' ? (answers[q.id] as string) : '';
      const { evaluation, notice } = await evaluateShortAnswerWithGemini(q, text);
      evaluations[q.id] = evaluation;
      obtainedMarks += evaluation.marksObtained;
      if (notice && !notices.includes(notice)) notices.push(notice);
    } else {
      const ev = evaluateObjectiveQuestion(q, answers[q.id]);
      evaluations[q.id] = ev;
      obtainedMarks += ev.marksObtained;
    }
  }

  obtainedMarks = Math.round(obtainedMarks * 2) / 2;
  const percentage = totalMarks > 0 ? Math.round((obtainedMarks / totalMarks) * 100) : 0;

  return { evaluations, totalMarks, obtainedMarks, percentage, notices };
}
