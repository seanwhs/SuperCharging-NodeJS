import { marked } from 'marked';
import DOMPurify from 'dompurify';

marked.setOptions({ gfm: true, breaks: false, async: false });

/**
 * Documents may wrap sections in rigor fences so readers can filter by
 * their chosen level:
 *
 *   :::applied
 *   hands-on content…
 *   :::
 *
 *   :::deep
 *   formal/deep-dive content…
 *   :::
 *
 * The fences become <div data-rigor="…"> wrappers; CSS in index.css shows
 * or hides them based on <body data-rigor="…">.
 */
export function applyRigorFences(markdown: string): string {
  return markdown
    .replace(/^:::applied[ \t]*\n([\s\S]*?)\n:::[ \t]*$/gm, (_m, inner: string) => {
      return `<div data-rigor="applied">\n\n${inner}\n\n</div>`;
    })
    .replace(/^:::deep[ \t]*\n([\s\S]*?)\n:::[ \t]*$/gm, (_m, inner: string) => {
      return `<div data-rigor="deep">\n\n${inner}\n\n</div>`;
    });
}

/** Render untrusted Markdown to sanitized HTML. */
export function renderMarkdown(markdown: string): string {
  const fenced = applyRigorFences(markdown);
  const html = marked.parse(fenced) as string;
  return DOMPurify.sanitize(html, {
    ADD_ATTR: ['data-rigor'],
    USE_PROFILES: { html: true },
  });
}

/** Strip everything except text — used for in-page search. */
export function markdownToText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/[#>*_\-|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function snippetAround(text: string, query: string, radius = 90): string {
  const index = text.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return '';
  const start = Math.max(0, index - radius);
  const end = Math.min(text.length, index + query.length + radius);
  return `${start > 0 ? '… ' : ''}${text.slice(start, end).trim()}${end < text.length ? ' …' : ''}`;
}
