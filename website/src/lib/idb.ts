export type LibraryKind =
  | 'book'
  | 'doc'
  | 'comic'
  | 'video'
  | 'slides'
  | 'guide'
  | 'story'
  | 'other';

export interface LibraryItem {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: LibraryKind;
  addedAt: string;
  blob: Blob;
}

export interface ManifestEntry {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: LibraryKind;
  addedAt: string;
  /** base64 payload, present only when the manifest includes data. */
  data?: string;
}

export const MAX_ITEM_BYTES = 25 * 1024 * 1024;

const DB_NAME = 'sn-portal-library';
const STORE = 'items';
const DB_VERSION = 1;

const MIME_RULES: Array<{ test: RegExp; kind: LibraryKind }> = [
  { test: /^(text\/markdown|application\/epub\+zip|application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml)/, kind: 'book' },
  { test: /^(text\/plain|application\/rtf)/, kind: 'doc' },
  { test: /^image\//, kind: 'comic' },
  { test: /^(video\/(mp4|webm)|application\/vnd\.ms-powerpoint|application\/vnd\.openxmlformats-officedocument\.presentationml)/, kind: 'video' },
];

export function isAllowedMime(mime: string): boolean {
  return (
    /^(text\/markdown|text\/plain)/.test(mime) ||
    /^image\/(png|jpeg|gif|webp|svg\+xml)$/.test(mime) ||
    /^video\/(mp4|webm)$/.test(mime) ||
    /^(application\/pdf|application\/epub\+zip|application\/msword|application\/rtf)/.test(mime) ||
    /^application\/vnd\.openxmlformats-officedocument\.(wordprocessingml|presentationml|spreadsheetml)/.test(mime) ||
    /^application\/vnd\.ms-(powerpoint|excel)/.test(mime)
  );
}

export function classifyFile(name: string, mime: string): LibraryKind {
  const lower = name.toLowerCase();
  if (/\.(md|markdown|txt|rtf)$/.test(lower)) return 'doc';
  if (/\.(pdf|epub|docx|doc)$/.test(lower)) return 'book';
  if (/\.(png|jpe?g|gif|webp|svg)$/.test(lower)) return 'comic';
  if (/\.(mp4|webm|mov)$/.test(lower)) return 'video';
  if (/\.(pptx?|key)$/.test(lower)) return 'slides';
  if (/\.(mp3|m4a|wav)$/.test(lower)) return 'story';
  if (/\.(gdoc|xlsx|csv|json)$/.test(lower)) return 'other';
  for (const rule of MIME_RULES) {
    if (rule.test.test(mime)) return rule.kind;
  }
  return 'other';
}

export interface ValidateResult {
  ok: boolean;
  error?: string;
}

export function validateFile(file: File): ValidateResult {
  if (file.size === 0) {
    return { ok: false, error: `${file.name} is empty.` };
  }
  if (file.size > MAX_ITEM_BYTES) {
    const mb = Math.round(MAX_ITEM_BYTES / (1024 * 1024));
    return { ok: false, error: `${file.name} exceeds the ${mb} MB limit.` };
  }
  if (!isAllowedMime(file.type)) {
    return {
      ok: false,
      error: `${file.name} has an unsupported type (${file.type || 'unknown'}). Allowed: markdown, text, PDF, EPUB, Word, PowerPoint, Excel, images, mp4/webm.`,
    };
  }
  return { ok: true };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' });
        store.createIndex('addedAt', 'addedAt');
        store.createIndex('kind', 'kind');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = run(tx.objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
    });
  } finally {
    db.close();
  }
}

/**
 * Storage shape: blobs are persisted as ArrayBuffers because IndexedDB
 * implementations structured-clone values across realms — a stored Blob can
 * come back without its prototype methods. ArrayBuffers are realm-neutral;
 * we wrap them back into a fresh Blob on every read.
 */
interface StoredItem {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: LibraryKind;
  addedAt: string;
  data: ArrayBuffer;
}

/** Blob → ArrayBuffer, working in every realm (jsdom lacks blob.arrayBuffer). */
export function blobToArrayBuffer(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === 'function') {
    return blob.arrayBuffer();
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
    reader.readAsArrayBuffer(blob);
  });
}

export async function addItem(item: LibraryItem): Promise<void> {
  const data = await blobToArrayBuffer(item.blob);
  const stored: StoredItem = {
    id: item.id,
    name: item.name,
    mime: item.mime,
    size: item.size,
    kind: item.kind,
    addedAt: item.addedAt,
    data,
  };
  await withStore('readwrite', (store) => store.put(stored) as unknown as IDBRequest<IDBValidKey>);
}

export async function getAllItems(): Promise<LibraryItem[]> {
  const stored = await withStore<StoredItem[]>('readonly', (store) => store.getAll() as IDBRequest<StoredItem[]>);
  return stored
    .map((item) => ({
      id: item.id,
      name: item.name,
      mime: item.mime,
      size: item.size,
      kind: item.kind,
      addedAt: item.addedAt,
      blob: new Blob([item.data], { type: item.mime }),
    }))
    .sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export async function deleteItem(id: string): Promise<void> {
  await withStore('readwrite', (store) => store.delete(id) as unknown as IDBRequest<undefined>);
}

export async function clearLibrary(): Promise<void> {
  await withStore('readwrite', (store) => store.clear() as unknown as IDBRequest<undefined>);
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(binary);
}

function base64ToBlob(base64: string, mime: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export async function exportManifest(includeData: boolean): Promise<string> {
  const stored = await withStore<StoredItem[]>('readonly', (store) => store.getAll() as IDBRequest<StoredItem[]>);
  const entries: ManifestEntry[] = [];
  for (const item of stored) {
    const entry: ManifestEntry = {
      id: item.id,
      name: item.name,
      mime: item.mime,
      size: item.size,
      kind: item.kind,
      addedAt: item.addedAt,
    };
    if (includeData) {
      entry.data = arrayBufferToBase64(item.data);
    }
    entries.push(entry);
  }
  return JSON.stringify(
    { format: 'sn-library-manifest-v1', exportedAt: new Date().toISOString(), items: entries },
    null,
    2,
  );
}

export interface ImportSummary {
  imported: number;
  skipped: number;
}

export async function importManifest(text: string): Promise<ImportSummary> {
  const parsed = JSON.parse(text) as { format?: string; items?: ManifestEntry[] };
  if (parsed.format !== 'sn-library-manifest-v1' || !Array.isArray(parsed.items)) {
    throw new Error('Not a valid library manifest (expected sn-library-manifest-v1).');
  }
  let imported = 0;
  let skipped = 0;
  for (const entry of parsed.items) {
    if (
      typeof entry.id !== 'string' ||
      typeof entry.name !== 'string' ||
      typeof entry.mime !== 'string' ||
      typeof entry.addedAt !== 'string' ||
      typeof entry.data !== 'string'
    ) {
      skipped += 1;
      continue;
    }
    const blob = base64ToBlob(entry.data, entry.mime);
    await addItem({
      id: entry.id,
      name: entry.name,
      mime: entry.mime,
      size: blob.size,
      kind: entry.kind ?? classifyFile(entry.name, entry.mime),
      addedAt: entry.addedAt,
      blob,
    });
    imported += 1;
  }
  return { imported, skipped };
}
