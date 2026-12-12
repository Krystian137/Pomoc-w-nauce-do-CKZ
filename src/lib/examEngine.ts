import type { ExamQuestion, ExamSet, ModuleBreakdownItem } from '../types';

export const PASS_THRESHOLD_PERCENT = 60;
export const RANDOM_EXAM_QUESTION_COUNT = 64;

/**
 * Checks whether the selected option indices exactly match the question's correct indices.
 * Official CKZ test questions may have 1, 2, or 3 correct answers; all must be selected.
 */
export function isQuestionAnswerCorrect(
  selectedIndices: number[],
  correctIndices: number[],
): boolean {
  if (correctIndices.length === 0) return false;
  const uniqueSelected = Array.from(new Set(selectedIndices)).sort((a, b) => a - b);
  const uniqueCorrect = Array.from(new Set(correctIndices)).sort((a, b) => a - b);
  if (uniqueSelected.length !== uniqueCorrect.length) return false;
  return uniqueSelected.every((val, idx) => val === uniqueCorrect[idx]);
}

export interface ExamEvaluation {
  score: number;
  totalQuestions: number;
  percentage: number;
  passed: boolean;
  moduleBreakdown: ModuleBreakdownItem[];
}

export function evaluateExamAttempt(
  questions: ExamQuestion[],
  answersByQuestionId: Record<string, number[]>,
): ExamEvaluation {
  const totalQuestions = questions.length;
  let score = 0;
  const moduleStats = new Map<string, { correct: number; total: number }>();

  for (const q of questions) {
    const selected = answersByQuestionId[q.id] ?? [];
    const ok = isQuestionAnswerCorrect(selected, q.correctIndices);
    if (ok) score += 1;

    const current = moduleStats.get(q.module) ?? { correct: 0, total: 0 };
    current.total += 1;
    if (ok) current.correct += 1;
    moduleStats.set(q.module, current);
  }

  const percentage =
    totalQuestions === 0 ? 0 : Math.round((score / totalQuestions) * 100);
  const passed = percentage >= PASS_THRESHOLD_PERCENT;

  const moduleBreakdown: ModuleBreakdownItem[] = Array.from(moduleStats.entries())
    .map(([module, stat]) => ({
      module,
      correct: stat.correct,
      total: stat.total,
      percentage: Math.round((stat.correct / stat.total) * 100),
    }))
    .sort((a, b) => a.percentage - b.percentage || b.total - a.total);

  return {
    score,
    totalQuestions,
    percentage,
    passed,
    moduleBreakdown,
  };
}

/**
 * Builds a randomized 64-question exam using Fisher-Yates shuffle without duplicate prompts.
 */
export function buildRandomExam(
  questionPool: ExamQuestion[],
  count: number = RANDOM_EXAM_QUESTION_COUNT,
  rng: () => number = Math.random,
): ExamSet {
  // Deduplicate by normalized prompt so the random exam never contains identical questions
  const seenPrompts = new Set<string>();
  const uniquePool: ExamQuestion[] = [];
  for (const q of questionPool) {
    const key = q.prompt.trim().toLowerCase();
    if (!seenPrompts.has(key)) {
      seenPrompts.add(key);
      uniquePool.push(q);
    }
  }

  const copy = [...uniquePool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }

  const targetCount = Math.min(count, copy.length);
  const picked: ExamQuestion[] = copy.slice(0, targetCount).map((q, idx) => ({
    ...q,
    id: `random-${idx + 1}-${q.id}`,
    number: idx + 1,
  }));

  const modCounts = new Map<string, number>();
  for (const q of picked) {
    modCounts.set(q.module, (modCounts.get(q.module) ?? 0) + 1);
  }
  const topModules = Array.from(modCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([m]) => m);

  return {
    id: `random-${Date.now()}`,
    number: 0,
    title: 'Losowy Egzamin (64 pytania)',
    description:
      'Zestaw 64 pytań wylosowanych ze wszystkich modułów bazy egzaminacyjnej CKZ.',
    questionCount: picked.length,
    topModules,
    questions: picked,
    isRandom: true,
  };
}
