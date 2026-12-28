import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { Reader } from '@/pages/Reader';
import { contentCatalog, findDoc, docUrl } from '@/data/content-catalog';

describe('reader listing', () => {
  it('renders the full catalog with type chips', () => {
    render(
      <MemoryRouter>
        <Reader />
      </MemoryRouter>,
    );
    for (const doc of contentCatalog) {
      expect(screen.getByText(doc.title)).toBeInTheDocument();
    }
    expect(screen.getByText('Part 01')).toBeInTheDocument();
  });

  it('filters by search query', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Reader />
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText(/search documents/i), 'event loop');
    expect(screen.getByText('Part 01 — Node.js Runtime Foundations')).toBeInTheDocument();
    expect(screen.queryByText('Main Book — Supercharging Node.js Applications')).not.toBeInTheDocument();
  });

  it('filters by document type', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Reader />
      </MemoryRouter>,
    );
    await user.click(screen.getByRole('button', { name: 'Guides' }));
    expect(screen.getByText('Student Guide')).toBeInTheDocument();
    expect(screen.queryByText('Companion Workbook')).not.toBeInTheDocument();
  });

  it('shows an empty state for nonsense queries', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Reader />
      </MemoryRouter>,
    );
    await user.type(screen.getByLabelText(/search documents/i), 'zzzz-not-a-thing');
    expect(screen.getByText(/nothing matches/i)).toBeInTheDocument();
  });
});

describe('catalog utilities', () => {
  it('resolves doc URLs under the Vite base path', () => {
    const base = import.meta.env.BASE_URL ?? '/';
    expect(docUrl('main-book.md')).toBe(`${base.replace(/\/$/, '')}/content/main-book.md`);
  });

  it('finds docs by id and misses unknown ids', () => {
    expect(findDoc('tutorial-00')?.file).toBe('tutorials/part-00-introduction.md');
    expect(findDoc('nope')).toBeUndefined();
  });
});
