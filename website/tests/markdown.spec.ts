import { describe, expect, it } from 'vitest';
import { applyRigorFences, markdownToText, renderMarkdown, snippetAround } from '@/lib/markdown';

describe('markdown rendering and sanitization', () => {
  it('strips script tags and event handlers (XSS defense)', () => {
    const hostile = 'Hello <script>alert(1)</script> <img src=x onerror="alert(2)"> world';
    const html = renderMarkdown(hostile);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onerror');
    expect(html).toContain('world');
  });

  it('preserves safe markdown structure: code, tables, lists', () => {
    const md = [
      '# Title',
      '',
      '- item one',
      '- item two',
      '',
      '```ts',
      'const x: number = 42;',
      '```',
      '',
      '| a | b |',
      '| - | - |',
      '| 1 | 2 |',
    ].join('\n');
    const html = renderMarkdown(md);
    expect(html).toContain('<h1>');
    expect(html).toContain('<li>item one</li>');
    expect(html).toContain('<code');
    expect(html).toContain('<table>');
  });

  it('keeps the data-rigor attribute that CSS keys off', () => {
    const md = ':::applied\nDo the thing hands-on.\n:::';
    const html = renderMarkdown(md);
    expect(html).toContain('data-rigor="applied"');
    expect(html).toContain('Do the thing hands-on.');
  });

  it('wraps deep sections the same way', () => {
    const md = ':::deep\nFormal analysis here.\n:::';
    expect(renderMarkdown(md)).toContain('data-rigor="deep"');
  });

  it('applyRigorFences is idempotent for ordinary markdown', () => {
    const md = '# Heading\n\nJust text.';
    expect(applyRigorFences(md)).toBe(md);
  });

  it('markdownToText strips code and markers for search', () => {
    const text = markdownToText('# Title\n\n```ts\nconst secret = 42;\n```\n\nBody **bold** text.');
    expect(text).not.toContain('const secret');
    expect(text).toContain('Body');
    expect(text).not.toContain('**');
  });

  it('snippetAround extracts context around a query', () => {
    const text = 'The transaction wraps the capacity check and the insert together.';
    const snippet = snippetAround(text, 'capacity');
    expect(snippet).toContain('capacity check');
    expect(text.toLowerCase().indexOf('capacity')).toBeGreaterThanOrEqual(0);
    expect(snippetAround(text, 'missing-word')).toBe('');
  });
});
