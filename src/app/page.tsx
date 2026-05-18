'use client';

import { useCallback, useEffect, useState } from 'react';
import { Notebook } from '@/types';
import { loadNotebooks } from '@/lib/storage';
import NotebookList from '@/components/NotebookList';
import NotebookEditor from '@/components/NotebookEditor';

export default function Home() {
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [activeNotebook, setActiveNotebook] = useState<Notebook | null>(null);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const nbs = await loadNotebooks();
    setNotebooks(nbs);
  }, []);

  useEffect(() => {
    refresh().then(() => setLoaded(true));
  }, [refresh]);

  const handleUpdate = useCallback((nb: Notebook) => {
    setActiveNotebook(nb);
    setNotebooks((prev) => {
      const idx = prev.findIndex((n) => n.id === nb.id);
      if (idx === -1) return [...prev, nb];
      const next = [...prev];
      next[idx] = nb;
      return next;
    });
  }, []);

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-400">
        <div className="text-center">
          <div className="text-4xl mb-3">✏️</div>
          <p>載入中…</p>
        </div>
      </div>
    );
  }

  if (activeNotebook) {
    return (
      <NotebookEditor
        notebook={activeNotebook}
        onUpdate={handleUpdate}
        onBack={() => {
          refresh();
          setActiveNotebook(null);
        }}
      />
    );
  }

  return (
    <NotebookList
      notebooks={notebooks}
      onOpen={setActiveNotebook}
      onRefresh={refresh}
    />
  );
}
