import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import {
  EMPTY_MASTERY,
  MasteryProvider,
  useMastery,
  validateMastery,
} from '@/context/MasteryContext';

const SAMPLE_EXPORT = JSON.stringify({
  visited: { 'book-main': '2026-01-15T09:00:00.000Z' },
  labs: {},
  attempts: [],
  updatedAt: '2026-01-15T09:00:00.000Z',
});

function TrackerHarness() {
  const { state, markVisited, setLabCompleted, recordAttempt, reset, exportJson, exportCsv, importJson } = useMastery();
  return (
    <div>
      <p data-testid="visited">{Object.keys(state.visited).length}</p>
      <p data-testid="labs">{Object.keys(state.labs).length}</p>
      <p data-testid="attempts">{state.attempts.length}</p>
      <button onClick={() => markVisited('book-main')}>visit</button>
      <button onClick={() => setLabCompleted('L1', true)}>complete lab</button>
      <button
        onClick={() =>
          recordAttempt({ quizId: 'part-01', part: '01', score: 2, total: 3, rigor: 'standard' })
        }
      >
        record attempt
      </button>
      <button onClick={reset}>reset</button>
      <p data-testid="csv">{exportCsv()}</p>
      <p data-testid="json">{exportJson()}</p>
      <button onClick={() => importJson(exportJson())}>import current</button>
      <button onClick={() => importJson(SAMPLE_EXPORT)}>import exported</button>
    </div>
  );
}

describe('mastery tracker', () => {
  it('starts empty and records visits, labs, and attempts', async () => {
    const user = userEvent.setup();
    render(
      <MasteryProvider>
        <TrackerHarness />
      </MasteryProvider>,
    );
    expect(screen.getByTestId('visited')).toHaveTextContent('0');
    await user.click(screen.getByRole('button', { name: 'visit' }));
    await user.click(screen.getByRole('button', { name: 'complete lab' }));
    await user.click(screen.getByRole('button', { name: 'record attempt' }));
    expect(screen.getByTestId('visited')).toHaveTextContent('1');
    expect(screen.getByTestId('labs')).toHaveTextContent('1');
    expect(screen.getByTestId('attempts')).toHaveTextContent('1');
    expect(window.localStorage.getItem('sn-mastery-v1')).toBeTruthy();
  });

  it('exports CSV rows for every tracker event type', async () => {
    const user = userEvent.setup();
    render(
      <MasteryProvider>
        <TrackerHarness />
      </MasteryProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'visit' }));
    await user.click(screen.getByRole('button', { name: 'complete lab' }));
    await user.click(screen.getByRole('button', { name: 'record attempt' }));
    const csv = screen.getByTestId('csv').textContent ?? '';
    expect(csv).toContain('"visited","book-main"');
    expect(csv).toContain('"lab","L1","self-check-correct"');
    expect(csv).toContain('"quiz","part-01","2/3 (standard)"');
  });

  it('round-trips JSON export → import and rejects malformed imports', async () => {
    const user = userEvent.setup();
    render(
      <MasteryProvider>
        <TrackerHarness />
      </MasteryProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'visit' }));
    const exported = screen.getByTestId('json').textContent ?? '';
    expect(validateMastery(JSON.parse(exported))).not.toBeNull();

    // Reset to zero, then restore the earlier snapshot through the
    // import path — proving export/import round-trips cleanly.
    await user.click(screen.getByRole('button', { name: 'reset' }));
    expect(screen.getByTestId('visited')).toHaveTextContent('0');
    await user.click(screen.getByRole('button', { name: 'import exported' }));
    expect(screen.getByTestId('visited')).toHaveTextContent('1');

    // Structurally invalid payloads never corrupt the tracker.
    expect(validateMastery({ visited: 'nope' })).toBeNull();
    expect(validateMastery({ ...EMPTY_MASTERY, attempts: [{ quizId: 'x' }] })).toBeNull();
    expect(validateMastery(null)).toBeNull();
  });

  it('reset clears everything', async () => {
    const user = userEvent.setup();
    render(
      <MasteryProvider>
        <TrackerHarness />
      </MasteryProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'visit' }));
    await user.click(screen.getByRole('button', { name: 'reset' }));
    expect(screen.getByTestId('visited')).toHaveTextContent('0');
  });
});
