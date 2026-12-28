import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileJson, FolderUp, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  addItem,
  getAllItems,
  deleteItem,
  clearLibrary,
  exportManifest,
  importManifest,
  validateFile,
  classifyFile,
  type LibraryItem,
} from '@/lib/idb';
import { cn } from '@/lib/utils';

const kindFilters = ['all', 'book', 'doc', 'comic', 'video', 'slides', 'story', 'other'] as const;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function Library() {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [filter, setFilter] = useState<(typeof kindFilters)[number]>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => {
    void getAllItems().then(setItems);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addFiles = useCallback(
    async (files: FileList | File[]) => {
      const results: string[] = [];
      for (const file of Array.from(files)) {
        const verdict = validateFile(file);
        if (!verdict.ok) {
          results.push(`✗ ${verdict.error}`);
          continue;
        }
        await addItem({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
          name: file.name,
          mime: file.type,
          size: file.size,
          kind: classifyFile(file.name, file.type),
          addedAt: new Date().toISOString(),
          blob: file,
        });
        results.push(`✓ Added ${file.name} (${formatBytes(file.size)})`);
      }
      setMessages(results);
      refresh();
    },
    [refresh],
  );

  const remove = async (id: string) => {
    await deleteItem(id);
    refresh();
  };

  const download = (item: LibraryItem) => {
    const url = URL.createObjectURL(item.blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = item.name;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const exportManifestFile = async (includeData: boolean) => {
    const json = await exportManifest(includeData);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = includeData ? 'library-manifest-full.json' : 'library-manifest-index.json';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const importManifestFile = async (fileList: FileList | null) => {
    const file = fileList?.[0];
    if (!file) return;
    try {
      const summary = await importManifest(await file.text());
      setMessages([`✓ Imported ${summary.imported} item(s), skipped ${summary.skipped}.`]);
      refresh();
    } catch (err) {
      setMessages([`✗ ${err instanceof Error ? err.message : 'Import failed.'}`]);
    }
  };

  const visible = filter === 'all' ? items : items.filter((item) => item.kind === filter);

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">My Library</h1>
        <p className="text-muted-foreground">
          Your private, browser-only content shelf: books, docs, comics, videos, slides, and
          stories. Files persist in IndexedDB — nothing is uploaded anywhere. Export a manifest to
          move your library between devices.
        </p>
      </header>

      <ErrorBoundary area="library">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragOver(false);
            void addFiles(event.dataTransfer.files);
          }}
          className={cn(
            'rounded-xl border-2 border-dashed p-10 text-center transition-colors',
            dragOver ? 'border-primary bg-primary/5' : 'border-muted-foreground/30',
          )}
        >
          <FolderUp className="mx-auto h-10 w-10 text-muted-foreground" aria-hidden="true" />
          <p className="mt-3 font-medium">Drag &amp; drop files here</p>
          <p className="text-sm text-muted-foreground">
            Markdown, PDF, EPUB, Word, PowerPoint, images, MP4/WebM, audio — up to 25 MB each.
          </p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => inputRef.current?.click()}>
            <Upload className="h-4 w-4" aria-hidden="true" /> Choose files
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            className="sr-only"
            aria-label="Choose files to add to the library"
            onChange={(event) => {
              if (event.target.files) void addFiles(event.target.files);
              event.target.value = '';
            }}
          />
        </div>

        {messages.length > 0 && (
          <ul className="rounded-lg border bg-muted/40 p-3 text-sm">
            {messages.map((message, i) => (
              <li key={i}>{message}</li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {kindFilters.map((option) => (
            <button
              key={option}
              onClick={() => setFilter(option)}
              aria-pressed={filter === option}
              className={cn(
                'rounded-full border px-3 py-1.5 text-sm capitalize transition-colors',
                filter === option
                  ? 'border-transparent bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option}
            </button>
          ))}
          <span className="mx-2 text-sm text-muted-foreground">
            {visible.length} item{visible.length === 1 ? '' : 's'}
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => void exportManifestFile(true)}>
              <FileJson className="h-4 w-4" aria-hidden="true" /> Export manifest (with data)
            </Button>
            <Button variant="outline" size="sm" onClick={() => void exportManifestFile(false)}>
              Export manifest (index only)
            </Button>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-accent">
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import manifest
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(event) => void importManifestFile(event.target.files)}
              />
            </label>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                if (window.confirm('Remove every item from your library?')) {
                  void clearLibrary().then(refresh);
                }
              }}
            >
              Clear library
            </Button>
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            Your library is empty. Add your first file above — it stays on this device.
          </p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {visible.map((item) => (
              <li key={item.id}>
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatBytes(item.size)} · {new Date(item.addedAt).toLocaleString()}
                      </p>
                    </div>
                    <Badge variant="secondary" className="capitalize">{item.kind}</Badge>
                    <Button variant="ghost" size="icon" onClick={() => download(item)} aria-label={`Download ${item.name}`}>
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => void remove(item.id)} aria-label={`Remove ${item.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </ErrorBoundary>
    </div>
  );
}
