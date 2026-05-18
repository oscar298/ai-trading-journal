import { Notebook, Page, Stroke } from '@/types';

const DB_NAME = 'handwriting-notes';
const DB_VERSION = 1;

let db: IDBDatabase | null = null;

export async function openDB(): Promise<IDBDatabase> {
  if (db) return db;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const database = (e.target as IDBOpenDBRequest).result;
      if (!database.objectStoreNames.contains('notebooks')) {
        database.createObjectStore('notebooks', { keyPath: 'id' });
      }
    };
    req.onsuccess = (e) => {
      db = (e.target as IDBOpenDBRequest).result;
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveNotebook(notebook: Notebook): Promise<void> {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('notebooks', 'readwrite');
    tx.objectStore('notebooks').put(notebook);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function loadNotebooks(): Promise<Notebook[]> {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('notebooks', 'readonly');
    const req = tx.objectStore('notebooks').getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteNotebook(id: string): Promise<void> {
  const database = await openDB();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('notebooks', 'readwrite');
    tx.objectStore('notebooks').delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function createBlankPage(width = 816, height = 1056): Page {
  return {
    id: crypto.randomUUID(),
    backgroundType: 'blank',
    width,
    height,
  };
}

export function createLinedPage(width = 816, height = 1056): Page {
  return {
    id: crypto.randomUUID(),
    backgroundType: 'lined',
    width,
    height,
  };
}

export function createGridPage(width = 816, height = 1056): Page {
  return {
    id: crypto.randomUUID(),
    backgroundType: 'grid',
    width,
    height,
  };
}

export function createNotebook(title: string, initialPage?: Page): Notebook {
  return {
    id: crypto.randomUUID(),
    title,
    pages: [initialPage ?? createBlankPage()],
    strokes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}

export function addStrokeToNotebook(notebook: Notebook, stroke: Stroke): Notebook {
  return {
    ...notebook,
    strokes: [...notebook.strokes, stroke],
    updatedAt: Date.now(),
  };
}

export function removeStrokesFromPage(notebook: Notebook, pageIndex: number, strokeIds: string[]): Notebook {
  const ids = new Set(strokeIds);
  return {
    ...notebook,
    strokes: notebook.strokes.filter(
      (s) => !(s.pageIndex === pageIndex && ids.has(s.id))
    ),
    updatedAt: Date.now(),
  };
}
