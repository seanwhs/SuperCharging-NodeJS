import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import hljs from 'highlight.js/lib/common';
import { ArrowLeft, ArrowRight, LoaderCircle, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { findDoc, docUrl, tutorialDocs } from '@/data/content-catalog';
import { renderMarkdown, markdownToText, snippetAround } from '@/lib/markdown';
import { useMastery } from '@/context/MasteryContext';
import { useRigor } from '@/context/RigorContext';

type DocState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; markdown: string; html: string };

function useDocLoader(file: string | undefined): DocState {
  const [state, setState] = useState<DocState>({ status: 'loading' });

  useEffect(() => {
    if (!file) {
      setState({ status: 'error', message: 'Unknown document.' });
      return;
    }
    let cancelled = false;
    setState({ status: 'loading' });
    fetch(docUrl(file))
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`The document could not be loaded (HTTP ${response.status}).`);
        }
        const markdown = await response.text();
        if (cancelled) return;
        setState({ status: 'ready', markdown, html: renderMarkdown(markdown) });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setState({
          status: 'error',
          message: err instanceof Error ? err.message : 'Failed to load document.',
        });
      });
    return () => {
      cancelled = true;
    };
  }, [file]);

  return state;
}

export function DocPage() {
  const { docId } = useParams<{ docId: string }>();
  const doc = findDoc(docId ?? '');
  const state = useDocLoader(doc?.file);
  const contentRef = useRef<HTMLDivElement>(null);
  const { markVisited } = useMastery();
  const { level } = useRigor();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (doc && state.status === 'ready') {
      markVisited(doc.id);
    }
  }, [doc, state.status, markVisited]);

  useEffect(() => {
    if (state.status !== 'ready' || !contentRef.current) return;
    const blocks = contentRef.current.querySelectorAll('pre code');
    blocks.forEach((block) => {
      if (!block.classList.contains('hljs')) {
        hljs.highlightElement(block as HTMLElement);
      }
    });
  }, [state.status]);

  const matches = useMemo(() => {
    if (state.status !== 'ready' || search.trim().length < 3) return [];
    const text = markdownToText(state.markdown);
    const snippets: string[] = [];
    const lower = text.toLowerCase();
    const needle = search.trim().toLowerCase();
    let cursor = 0;
    while (snippets.length < 5) {
      const index = lower.indexOf(needle, cursor);
      if (index < 0) break;
      snippets.push(snippetAround(text, needle));
      cursor = index + needle.length;
    }
    const totalMatches = lower.split(needle).length - 1;
    return snippets.map((snippet, i) => ({ snippet, totalMatches: i === 0 ? totalMatches : 0 }));
  }, [state, search]);

  if (!doc) {
    return (
      <div className="mx-auto max-w-md rounded-lg border border-dashed p-10 text-center">
        <p className="font-medium">That document does not exist.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link to="/read">
            <ArrowLeft className="h-4 w-4" /> Back to the reader
          </Link>
        </Button>
      </div>
    );
  }

  const tutorialIndex = tutorialDocs.findIndex((t) => t.id === doc.id);
  const previous = tutorialIndex > 0 ? tutorialDocs[tutorialIndex - 1] : undefined;
  const next =
    tutorialIndex >= 0 && tutorialIndex < tutorialDocs.length - 1
      ? tutorialDocs[tutorialIndex + 1]
      : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            className="border-transparent text-white"
            style={{ backgroundColor: doc.accent }}
          >
            {doc.kind === 'tutorial' ? `Part ${doc.part}` : doc.kind}
          </Badge>
          <h1 className="text-2xl font-bold">{doc.title}</h1>
        </div>
        <label className="relative w-full max-w-xs">
          <span className="sr-only">Search inside this document</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search inside…"
            className="h-9 w-full rounded-md border bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      </div>

      {matches.length > 0 && (
        <Card>
          <CardContent className="space-y-2 p-4 text-sm">
            <p className="font-medium">
              {matches[0].totalMatches} match{matches[0].totalMatches === 1 ? '' : 'es'} for “{search.trim()}”
            </p>
            <ul className="space-y-1 text-muted-foreground">
              {matches.map((match, i) => (
                <li key={i} className="truncate font-mono text-xs">{match.snippet}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <ErrorBoundary area="document reader">
        {state.status === 'loading' && (
          <div className="flex items-center gap-2 rounded-lg border border-dashed p-10 text-muted-foreground">
            <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading {doc.file}…
          </div>
        )}
        {state.status === 'error' && (
          <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-6">
            <p className="font-semibold">Could not load this document</p>
            <p className="mt-1 text-sm text-muted-foreground">{state.message}</p>
            <Button asChild variant="outline" size="sm" className="mt-3">
              <Link to="/read">Back to the reader</Link>
            </Button>
          </div>
        )}
        {state.status === 'ready' && (
          <article
            ref={contentRef}
            data-rigor-level={level}
            className="prose-book max-w-none"
            // The HTML comes from renderMarkdown(): marked + DOMPurify with
            // scripts stripped, so setting innerHTML is safe here.
            dangerouslySetInnerHTML={{ __html: state.html }}
          />
        )}
      </ErrorBoundary>

      {doc.kind === 'tutorial' && (
        <nav aria-label="Tutorial pagination" className="flex justify-between gap-3 border-t pt-4">
          {previous ? (
            <Button asChild variant="outline" size="sm">
              <Link to={`/read/${previous.id}`}>
                <ArrowLeft className="h-4 w-4" /> Part {previous.part}
              </Link>
            </Button>
          ) : (
            <span />
          )}
          {next ? (
            <Button asChild size="sm">
              <Link to={`/read/${next.id}`}>
                Part {next.part} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link to="/assessments">
                Take the assessments <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          )}
        </nav>
      )}
    </div>
  );
}
