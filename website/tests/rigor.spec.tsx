import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RIGOR_ORDER, RIGOR_LABELS, RigorProvider, useRigor, type RigorLevel } from '@/context/RigorContext';

function RigorHarness() {
  const { level, setLevel } = useRigor();
  return (
    <div>
      <p data-testid="current">{level}</p>
      {RIGOR_ORDER.map((option: RigorLevel) => (
        <button key={option} onClick={() => setLevel(option)}>
          {RIGOR_LABELS[option]}
        </button>
      ))}
    </div>
  );
}

describe('rigor toggles', () => {
  it('defaults to the Standard level', () => {
    render(<RigorProvider><RigorHarness /></RigorProvider>);
    expect(screen.getByTestId('current')).toHaveTextContent('standard');
  });

  it('persists the chosen level across remounts', async () => {
    const user = userEvent.setup();
    const first = render(
      <RigorProvider>
        <RigorHarness />
      </RigorProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Deep-Dive / Formal' }));
    expect(screen.getByTestId('current')).toHaveTextContent('deep');

    first.unmount();
    render(
      <RigorProvider>
        <RigorHarness />
      </RigorProvider>,
    );
    expect(screen.getByTestId('current')).toHaveTextContent('deep');
    expect(window.localStorage.getItem('sn-rigor-v1')).toContain('deep');
  });

  it('reflects the level on <body data-rigor> for CSS visibility rules', async () => {
    const user = userEvent.setup();
    render(
      <RigorProvider>
        <RigorHarness />
      </RigorProvider>,
    );
    expect(document.body.dataset.rigor).toBe('standard');
    await user.click(screen.getByRole('button', { name: 'Applied / Simulation' }));
    expect(document.body.dataset.rigor).toBe('applied');
  });
});
