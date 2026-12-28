import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Search } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { contentCatalog, type ContentKind } from '@/data/content-catalog';
import { cn } from '@/lib/utils';

const kindFilters: Array<{ value: ContentKind | 'all'; label: string }> = [
  { value: 'all', label: 'Everything' },
  { value: 'book', label: 'Books' },
  { value: 'workbook', label: 'Workbook' },
  { value: 'tutorial', label: 'Tutorials' },
  { value: 'guide', label: 'Guides' },
];

export function Reader() {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<ContentKind | 'all'>('all');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contentCatalog.filter((doc) => {
      if (kind !== 'all' && doc.kind !== kind) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.description.toLowerCase().includes(q) ||
        doc.tags.some((tag) => tag.includes(q))
      );
    });
  }, [query, kind]);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Reader</h1>
        <p className="text-muted-foreground">
          The full library: the main book, the companion workbook, seven tutorial parts, and the
          student guide. Use the rigor switch in the header to tune Applied, Standard, and
          Deep-Dive sections inside each document.
        </p>
      </header>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="relative w-full max-w-md">
          <span className="sr-only">Search documents</span>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search titles, topics, tags…"
            className="h-10 w-full rounded-md border bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
        <div role="group" aria-label="Filter by type" className="flex flex-wrap gap-1.5">
          {kindFilters.map((filter) => (
            <button
              key={filter.value}
              onClick={() => setKind(filter.value)}
              aria-pressed={kind === filter.value}
              className={cn(
                'rounded-full border px-3 py-1.5 text-sm transition-colors',
                kind === filter.value
                  ? 'border-transparent bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>

      {results.length === 0 ? (
        <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
          Nothing matches “{query}”. Try a different term — or a broader type filter.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {results.map((doc) => (
            <Link key={doc.id} to={`/read/${doc.id}`} className="group">
              <Card className="h-full transition-shadow group-hover:shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className="border-transparent text-white"
                      style={{ backgroundColor: doc.accent }}
                    >
                      {doc.kind === 'tutorial' ? `Part ${doc.part}` : doc.kind}
                    </Badge>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />~{doc.minutes} min
                    </span>
                  </div>
                  <CardTitle className="pt-2 group-hover:underline">{doc.title}</CardTitle>
                  <CardDescription>{doc.description}</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="flex flex-wrap gap-1.5">
                    {doc.tags.map((tag) => (
                      <Badge key={tag} variant="secondary" className="font-normal">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}

      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        Prefer paper or Word? Grab the PDF/DOCX versions on the{' '}
        <Link to="/downloads" className="font-medium text-primary underline">
          Downloads
        </Link>{' '}
        page.
      </p>
    </div>
  );
}
