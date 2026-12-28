import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { RigorLevel } from '@/context/RigorContext';

export interface LabRecord {
  labId: string;
  completedAt: string;
  selfCheckCorrect: boolean;
}

export interface QuizAttempt {
  quizId: string;
  part: string;
  score: number;
  total: number;
  at: string;
  rigor: RigorLevel;
}

export interface MasteryState {
  visited: Record<string, string>;
  labs: Record<string, LabRecord>;
  attempts: QuizAttempt[];
  updatedAt: string;
}

export const EMPTY_MASTERY: MasteryState = {
  visited: {},
  labs: {},
  attempts: [],
  updatedAt: new Date(0).toISOString(),
};

export interface ImportResult {
  ok: boolean;
  message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Structural validation so a malformed import can never corrupt the tracker. */
export function validateMastery(value: unknown): MasteryState | null {
  if (!isRecord(value)) return null;
  const { visited, labs, attempts, updatedAt } = value;
  if (!isRecord(visited) || !isRecord(labs) || !Array.isArray(attempts)) return null;
  for (const entry of Object.values(visited)) {
    if (typeof entry !== 'string') return null;
  }
  for (const lab of Object.values(labs)) {
    if (!isRecord(lab)) return null;
    if (typeof lab.labId !== 'string' || typeof lab.completedAt !== 'string') return null;
    if (typeof lab.selfCheckCorrect !== 'boolean') return null;
  }
  for (const attempt of attempts) {
    if (!isRecord(attempt)) return null;
    if (
      typeof attempt.quizId !== 'string' ||
      typeof attempt.part !== 'string' ||
      typeof attempt.score !== 'number' ||
      typeof attempt.total !== 'number' ||
      typeof attempt.at !== 'string' ||
      (attempt.rigor !== 'applied' && attempt.rigor !== 'standard' && attempt.rigor !== 'deep')
    ) {
      return null;
    }
  }
  return {
    visited: visited as Record<string, string>,
    labs: labs as Record<string, LabRecord>,
    attempts: attempts as QuizAttempt[],
    updatedAt: typeof updatedAt === 'string' ? updatedAt : new Date().toISOString(),
  };
}

function masteryToCsv(state: MasteryState): string {
  const rows: string[][] = [
    ['type', 'id', 'detail', 'timestamp'],
    ...Object.entries(state.visited).map(([id, at]) => ['visited', id, '', at]),
    ...Object.values(state.labs).map((lab) => [
      'lab',
      lab.labId,
      lab.selfCheckCorrect ? 'self-check-correct' : 'completed',
      lab.completedAt,
    ]),
    ...state.attempts.map((a) => [
      'quiz',
      a.quizId,
      `${a.score}/${a.total} (${a.rigor})`,
      a.at,
    ]),
  ];
  return rows
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
    .join('\n');
}

const STORAGE_KEY = 'sn-mastery-v1';

interface MasteryContextValue {
  state: MasteryState;
  markVisited: (docId: string) => void;
  setLabCompleted: (labId: string, selfCheckCorrect: boolean) => void;
  recordAttempt: (attempt: Omit<QuizAttempt, 'at'>) => void;
  reset: () => void;
  exportJson: () => string;
  exportCsv: () => string;
  importJson: (text: string) => ImportResult;
}

const MasteryContext = createContext<MasteryContextValue | null>(null);

function loadInitial(): MasteryState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_MASTERY;
    return validateMastery(JSON.parse(raw)) ?? EMPTY_MASTERY;
  } catch {
    return EMPTY_MASTERY;
  }
}

export function MasteryProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MasteryState>(loadInitial);

  const persist = useCallback((next: MasteryState) => {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    setState(stamped);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    } catch {
      // Same graceful degradation as useLocalStorage.
    }
  }, []);

  const markVisited = useCallback(
    (docId: string) => {
      setState((current) => {
        if (current.visited[docId]) return current;
        const next = { ...current, visited: { ...current.visited, [docId]: new Date().toISOString() } };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const setLabCompleted = useCallback(
    (labId: string, selfCheckCorrect: boolean) => {
      setState((current) => {
        const next = {
          ...current,
          labs: {
            ...current.labs,
            [labId]: { labId, completedAt: new Date().toISOString(), selfCheckCorrect },
          },
        };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const recordAttempt = useCallback(
    (attempt: Omit<QuizAttempt, 'at'>) => {
      setState((current) => {
        const next = { ...current, attempts: [...current.attempts, { ...attempt, at: new Date().toISOString() }] };
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const reset = useCallback(() => {
    persist({ visited: {}, labs: {}, attempts: [], updatedAt: new Date().toISOString() });
  }, [persist]);

  const exportJson = useCallback(() => JSON.stringify(state, null, 2), [state]);
  const exportCsv = useCallback(() => masteryToCsv(state), [state]);

  const importJson = useCallback(
    (text: string): ImportResult => {
      try {
        const parsed = validateMastery(JSON.parse(text));
        if (!parsed) {
          return { ok: false, message: 'That file does not match the mastery tracker format.' };
        }
        persist(parsed);
        return { ok: true, message: 'Mastery tracker imported successfully.' };
      } catch {
        return { ok: false, message: 'That file is not valid JSON.' };
      }
    },
    [persist],
  );

  const value = useMemo(
    () => ({ state, markVisited, setLabCompleted, recordAttempt, reset, exportJson, exportCsv, importJson }),
    [state, markVisited, setLabCompleted, recordAttempt, reset, exportJson, exportCsv, importJson],
  );

  return <MasteryContext.Provider value={value}>{children}</MasteryContext.Provider>;
}

export function useMastery(): MasteryContextValue {
  const ctx = useContext(MasteryContext);
  if (!ctx) {
    throw new Error('useMastery must be used inside MasteryProvider');
  }
  return ctx;
}
