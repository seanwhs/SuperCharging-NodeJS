import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { quizBank } from '@/data/quiz-bank';
import { isValidQuizItem, scoreQuiz, selectQuizItems } from '@/lib/quiz';
import { MasteryProvider } from '@/context/MasteryContext';
import { RigorProvider } from '@/context/RigorContext';
import { Assessments } from '@/pages/Assessments';

describe('quiz bank integrity (audit gate)', () => {
  it('every item passes schema validation and has an in-range answer with a rationale', () => {
    expect(quizBank.length).toBeGreaterThanOrEqual(20);
    for (const item of quizBank) {
      expect(isValidQuizItem(item), `item ${item.id} is invalid`).toBe(true);
      expect(item.explanation.length).toBeGreaterThan(10);
      expect(item.answerIndex).toBeGreaterThanOrEqual(0);
      expect(item.answerIndex).toBeLessThan(item.options.length);
    }
  });

  it('covers every tutorial part with at least 3 questions', () => {
    for (const part of ['00', '01', '02', '03', '04', '05', '06']) {
      const count = quizBank.filter((item) => item.part === part).length;
      expect(count, `part ${part} has too few questions`).toBeGreaterThanOrEqual(3);
    }
  });
});

describe('scoring and rigor selection', () => {
  it('selectQuizItems hides deep-dive items below Deep level', () => {
    const standard = selectQuizItems(quizBank, 'standard');
    const deep = selectQuizItems(quizBank, 'deep');
    expect(standard.every((item) => item.rigor === 'standard')).toBe(true);
    expect(deep.length).toBeGreaterThan(standard.length);
    expect(selectQuizItems(quizBank, 'applied')).toEqual(standard);
  });

  it('scoreQuiz marks exact matches correct', () => {
    const items = quizBank.slice(0, 3);
    const answers = Object.fromEntries(items.map((item) => [item.id, item.answerIndex]));
    const wrong = scoreQuiz(items, { ...answers, [items[1].id]: (items[1].answerIndex + 1) % items[1].options.length });
    expect(wrong.score).toBe(2);
    expect(wrong.total).toBe(3);
    expect(wrong.rows[1].correct).toBe(false);
  });
});

describe('Assessments page end-to-end (rendered)', () => {
  it('answers Part 01 questions, submits, and shows explanations', async () => {
    const user = userEvent.setup();
    render(
      <RigorProvider>
        <MasteryProvider>
          <Assessments />
        </MasteryProvider>
      </RigorProvider>,
    );

    // Scope to Part 01, which has 3 standard questions.
    await user.selectOptions(screen.getByLabelText(/scope/i), '01');
    const partItems = selectQuizItems(
      quizBank.filter((item) => item.part === '01'),
      'standard',
    );
    expect(partItems.length).toBeGreaterThan(0);

    // Radios render in item order; click the correct option of each item.
    const radios = screen.getAllByRole('radio');
    for (let itemIndex = 0; itemIndex < partItems.length; itemIndex += 1) {
      const item = partItems[itemIndex];
      const radioIndex = itemIndex * item.options.length + item.answerIndex;
      await user.click(radios[radioIndex]);
    }

    await user.click(screen.getByRole('button', { name: /submit/i }));
    expect(screen.getByText(/Score: 3\/3/)).toBeInTheDocument();
    for (const item of partItems) {
      expect(
        screen.getAllByText(item.explanation.slice(0, 20), { exact: false }).length,
      ).toBeGreaterThan(0);
    }

    // The attempt is recorded in the tracker.
    expect(window.localStorage.getItem('sn-mastery-v1')).toContain('"part-01"');
  });
});
