import { createContext, useContext, useEffect, useMemo } from 'react';
import { useLocalStorage } from '@/hooks/useLocalStorage';

/**
 * Rigor levels map to the book's three reading modes:
 * - applied:  hands-on, simulation-first ("Applied / Simulation")
 * - standard: the default teaching path ("Analytical / Standard")
 * - deep:     formal treatment with extra depth ("Deep-Dive / Formal")
 */
export type RigorLevel = 'applied' | 'standard' | 'deep';

export const RIGOR_ORDER: RigorLevel[] = ['applied', 'standard', 'deep'];

export const RIGOR_LABELS: Record<RigorLevel, string> = {
  applied: 'Applied / Simulation',
  standard: 'Analytical / Standard',
  deep: 'Deep-Dive / Formal',
};

const STORAGE_KEY = 'sn-rigor-v1';

interface RigorContextValue {
  level: RigorLevel;
  setLevel: (level: RigorLevel) => void;
}

const RigorContext = createContext<RigorContextValue | null>(null);

export function RigorProvider({ children }: { children: React.ReactNode }) {
  const [level, setLevel] = useLocalStorage<RigorLevel>(STORAGE_KEY, 'standard');

  // Reflect the level on <body data-rigor="..."> so CSS can show/hide
  // applied and deep-dive sections inside rendered documents.
  useEffect(() => {
    document.body.dataset.rigor = level;
    return () => {
      delete document.body.dataset.rigor;
    };
  }, [level]);

  const value = useMemo(() => ({ level, setLevel }), [level, setLevel]);
  return <RigorContext.Provider value={value}>{children}</RigorContext.Provider>;
}

export function useRigor(): RigorContextValue {
  const ctx = useContext(RigorContext);
  if (!ctx) {
    throw new Error('useRigor must be used inside RigorProvider');
  }
  return ctx;
}
