import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Library } from '@/pages/Library';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import {
  classifyFile,
  exportManifest,
  getAllItems,
  importManifest,
  isAllowedMime,
  validateFile,
} from '@/lib/idb';

function makeFile(name: string, mime: string, contents = 'hello world'): File {
  return new File([contents], name, { type: mime });
}

/** jsdom Blobs lack .text() — read through FileReader, which they do support. */
function blobToText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
    reader.readAsText(blob);
  });
}

describe('file validation rules', () => {
  it('accepts supported types and rejects unsupported or empty files', () => {
    expect(validateFile(makeFile('notes.md', 'text/markdown')).ok).toBe(true);
    expect(validateFile(makeFile('book.pdf', 'application/pdf')).ok).toBe(true);
    expect(validateFile(makeFile('run.exe', 'application/x-msdownload')).ok).toBe(false);
    expect(validateFile(makeFile('empty.md', 'text/markdown', '')).ok).toBe(false);
    expect(isAllowedMime('video/mp4')).toBe(true);
    expect(isAllowedMime('application/x-msdownload')).toBe(false);
  });

  it('classifies files into library kinds', () => {
    expect(classifyFile('chapter.md', 'text/markdown')).toBe('doc');
    expect(classifyFile('book.epub', 'application/epub+zip')).toBe('book');
    expect(classifyFile('panel.png', 'image/png')).toBe('comic');
    expect(classifyFile('lecture.pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation')).toBe('slides');
    expect(classifyFile('clip.mp4', 'video/mp4')).toBe('video');
  });
});

describe('Library page (IndexedDB round trip)', () => {
  it('stores an uploaded file, lists it, and deletes it', async () => {
    const user = userEvent.setup();
    render(
      <ErrorBoundary area="library">
        <Library />
      </ErrorBoundary>,
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).not.toBeNull();

    await user.upload(input, makeFile('my-notes.md', 'text/markdown', '# Notes\ncontent'));
    await waitFor(() => {
      expect(screen.getByText('my-notes.md')).toBeInTheDocument();
    });

    const stored = await getAllItems();
    expect(stored).toHaveLength(1);
    expect(stored[0].kind).toBe('doc');
    expect(await blobToText(stored[0].blob)).toContain('# Notes');

    await user.click(screen.getByRole('button', { name: /remove my-notes\.md/i }));
    await waitFor(() => {
      expect(screen.queryByText('my-notes.md')).not.toBeInTheDocument();
    });
    expect(await getAllItems()).toHaveLength(0);
  });

  it('rejects unsupported uploads with a visible message', async () => {
    const user = userEvent.setup();
    render(
      <ErrorBoundary area="library">
        <Library />
      </ErrorBoundary>,
    );
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, makeFile('payload.exe', 'application/x-msdownload'));
    expect(await screen.findByText(/unsupported type/i)).toBeInTheDocument();
    expect(await getAllItems()).toHaveLength(0);
  });

  it('manifest export → import restores items with identical payloads', async () => {
    const user = userEvent.setup();
    render(
      <ErrorBoundary area="library">
        <Library />
      </ErrorBoundary>,
    );
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    await user.upload(input, makeFile('roundtrip.md', 'text/markdown', 'manifest round trip'));
    await waitFor(() => {
      expect(screen.getByText('roundtrip.md')).toBeInTheDocument();
    });

    const manifest = await exportManifest(true);
    const parsed = JSON.parse(manifest) as { format: string; items: Array<{ name: string; data: string }> };
    expect(parsed.format).toBe('sn-library-manifest-v1');
    expect(parsed.items[0].name).toBe('roundtrip.md');

    // Wipe, then import the manifest back.
    const { clearLibrary } = await import('@/lib/idb');
    await clearLibrary();
    expect(await getAllItems()).toHaveLength(0);

    const summary = await importManifest(manifest);
    expect(summary.imported).toBe(1);
    expect(summary.skipped).toBe(0);
    const restored = await getAllItems();
    expect(restored[0].name).toBe('roundtrip.md');
    expect(await blobToText(restored[0].blob)).toBe('manifest round trip');
  });
});
