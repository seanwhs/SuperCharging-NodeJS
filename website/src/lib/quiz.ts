export type QuizRigor = 'standard' | 'deep';

export interface QuizItem {
  id: string;
  part: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  rigor: QuizRigor;
}

export interface QuizResultRow {
  item: QuizItem;
  chosenIndex: number | null;
  correct: boolean;
}

export interface QuizScore {
  score: number;
  total: number;
  rows: QuizResultRow[];
}

/**
 * Validate a quiz item shape. The audit gate requires every item to carry
 * an answer index and a rationale — this is the single place that enforces it.
 */
export function isValidQuizItem(value: unknown): value is QuizItem {
  if (typeof value !== 'object' || value === null) return false;
  const item = value as Partial<QuizItem>;
  return (
    typeof item.id === 'string' &&
    typeof item.part === 'string' &&
    typeof item.prompt === 'string' &&
    Array.isArray(item.options) &&
    item.options.length >= 2 &&
    item.options.every((option) => typeof option === 'string') &&
    typeof item.answerIndex === 'number' &&
    Number.isInteger(item.answerIndex) &&
    item.answerIndex >= 0 &&
    item.answerIndex < (item.options?.length ?? 0) &&
    typeof item.explanation === 'string' &&
    item.explanation.length > 0 &&
    (item.rigor === 'standard' || item.rigor === 'deep')
  );
}

export function selectQuizItems(all: QuizItem[], level: 'applied' | 'standard' | 'deep'): QuizItem[] {
  if (level === 'deep') return all;
  return all.filter((item) => item.rigor === 'standard');
}

export function scoreQuiz(items: QuizItem[], answers: Record<string, number>): QuizScore {
  const rows: QuizResultRow[] = items.map((item) => {
    const chosenIndex = answers[item.id] ?? null;
    return { item, chosenIndex, correct: chosenIndex === item.answerIndex };
  });
  return {
    score: rows.filter((row) => row.correct).length,
    total: items.length,
    rows,
  };
}
