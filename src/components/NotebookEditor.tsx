'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Notebook, Page, Stroke, ToolSettings } from '@/types';
import { addStrokeToNotebook, createBlankPage, createGridPage, createLinedPage, removeStrokesFromPage, saveNotebook } from '@/lib/storage';
import { loadPdfPages } from '@/lib/pdfLoader';
import Toolbar from './Toolbar';
import DrawingCanvas from './DrawingCanvas';
import PageThumbnail from './PageThumbnail';

interface Props {
  notebook: Notebook;
  onUpdate: (nb: Notebook) => void;
  onBack: () => void;
}

const DEFAULT_SETTINGS: ToolSettings = {
  tool: 'pen',
  color: '#1a1a1a',
  size: 4,
  opacity: 1,
};

export default function NotebookEditor({ notebook, onUpdate, onBack }: Props) {
  const [settings, setSettings] = useState<ToolSettings>(DEFAULT_SETTINGS);
  const [pageIndex, setPageIndex] = useState(0);
  const [scale, setScale] = useState(1);
  const [undoStack, setUndoStack] = useState<Stroke[][]>([]);
  const [redoStack, setRedoStack] = useState<Stroke[][]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const page = notebook.pages[pageIndex];

  const autoSave = useCallback(
    (nb: Notebook) => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        setSaving(true);
        await saveNotebook(nb);
        setSaving(false);
      }, 1000);
    },
    []
  );

  const updateNotebook = useCallback(
    (nb: Notebook) => {
      onUpdate(nb);
      autoSave(nb);
    },
    [onUpdate, autoSave]
  );

  const handleStrokeComplete = useCallback(
    (stroke: Stroke) => {
      setUndoStack((prev) => [...prev, notebook.strokes]);
      setRedoStack([]);
      const updated = addStrokeToNotebook(notebook, stroke);
      updateNotebook(updated);
    },
    [notebook, updateNotebook]
  );

  const handleErase = useCallback(
    (ids: string[]) => {
      setUndoStack((prev) => [...prev, notebook.strokes]);
      setRedoStack([]);
      const updated = removeStrokesFromPage(notebook, pageIndex, ids);
      updateNotebook(updated);
    },
    [notebook, pageIndex, updateNotebook]
  );

  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r, notebook.strokes]);
    setUndoStack((u) => u.slice(0, -1));
    const updated = { ...notebook, strokes: prev, updatedAt: Date.now() };
    updateNotebook(updated);
  }, [undoStack, notebook, updateNotebook]);

  const handleRedo = useCallback(() => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((u) => [...u, notebook.strokes]);
    setRedoStack((r) => r.slice(0, -1));
    const updated = { ...notebook, strokes: next, updatedAt: Date.now() };
    updateNotebook(updated);
  }, [redoStack, notebook, updateNotebook]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleUndo, handleRedo]);

  const addPage = (type: 'blank' | 'lined' | 'grid') => {
    const newPage =
      type === 'lined' ? createLinedPage() : type === 'grid' ? createGridPage() : createBlankPage();
    const pages = [...notebook.pages, newPage];
    const updated = { ...notebook, pages, updatedAt: Date.now() };
    updateNotebook(updated);
    setPageIndex(pages.length - 1);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type === 'application/pdf') {
      const dataUrls = await loadPdfPages(file);
      const newPages: Page[] = dataUrls.map((data, i) => ({
        id: crypto.randomUUID(),
        backgroundType: 'pdf',
        backgroundData: data,
        pdfPageIndex: i,
        width: 816,
        height: 1056,
      }));
      const pages = [...notebook.pages, ...newPages];
      const updated = { ...notebook, pages, updatedAt: Date.now() };
      updateNotebook(updated);
      setPageIndex(notebook.pages.length);
    } else if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const data = ev.target?.result as string;
        const img = new window.Image();
        img.onload = () => {
          const aspectRatio = img.height / img.width;
          const w = 816;
          const h = Math.round(w * aspectRatio);
          const newPage: Page = {
            id: crypto.randomUUID(),
            backgroundType: 'image',
            backgroundData: data,
            width: w,
            height: h,
          };
          const pages = [...notebook.pages, newPage];
          const updated = { ...notebook, pages, updatedAt: Date.now() };
          updateNotebook(updated);
          setPageIndex(pages.length - 1);
        };
        img.src = data;
      };
      reader.readAsDataURL(file);
    }
    // Reset input
    e.target.value = '';
  };

  const handleExport = () => {
    const canvas = document.createElement('canvas');
    canvas.width = page.width;
    canvas.height = page.height;
    const ctx = canvas.getContext('2d')!;

    const doExport = () => {
      import('@/lib/canvas').then(({ drawBackground, drawStroke }) => {
        const bgImg = page.backgroundData ? (() => {
          const img = new Image();
          img.src = page.backgroundData!;
          return img;
        })() : undefined;

        const render = () => {
          drawBackground(ctx, page.backgroundType, page.width, page.height, bgImg);
          notebook.strokes
            .filter((s) => s.pageIndex === pageIndex)
            .forEach((s) => drawStroke(ctx, s));
          const link = document.createElement('a');
          link.download = `${notebook.title}-page${pageIndex + 1}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
        };

        if (bgImg && !bgImg.complete) {
          bgImg.onload = render;
        } else {
          render();
        }
      });
    };
    doExport();
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-2 bg-white border-b border-gray-200">
        <button
          onClick={onBack}
          className="text-gray-500 hover:text-gray-800 transition-colors text-sm"
        >
          ← 返回
        </button>
        <h1 className="font-semibold text-gray-800 flex-1 truncate">{notebook.title}</h1>
        {saving && <span className="text-xs text-gray-400">儲存中…</span>}
        <div className="flex items-center gap-2">
          {/* Zoom */}
          <select
            value={scale}
            onChange={(e) => setScale(Number(e.target.value))}
            className="text-xs border border-gray-200 rounded px-1 py-1 bg-white"
          >
            <option value={0.5}>50%</option>
            <option value={0.75}>75%</option>
            <option value={1}>100%</option>
            <option value={1.25}>125%</option>
            <option value={1.5}>150%</option>
          </select>
          {/* Upload */}
          <button
            onClick={() => fileInputRef.current?.click()}
            className="text-xs px-2 py-1 border border-gray-200 rounded hover:bg-gray-50 transition-colors"
          >
            上傳 PDF / 圖片
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
          {/* Export */}
          <button
            onClick={handleExport}
            className="text-xs px-2 py-1 bg-indigo-600 text-white rounded hover:bg-indigo-700 transition-colors"
          >
            匯出 PNG
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <Toolbar
        settings={settings}
        onChange={(s) => setSettings((prev) => ({ ...prev, ...s }))}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Page thumbnails */}
        <aside className="w-24 bg-gray-50 border-r border-gray-200 flex flex-col overflow-y-auto py-3 gap-2 items-center">
          {notebook.pages.map((p, i) => (
            <PageThumbnail
              key={p.id}
              page={p}
              strokes={notebook.strokes}
              pageIndex={i}
              isActive={i === pageIndex}
              onClick={() => setPageIndex(i)}
            />
          ))}
          {/* Add page buttons */}
          <div className="flex flex-col gap-1 px-2 mt-2 w-full">
            <button
              onClick={() => addPage('blank')}
              className="text-xs text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded py-1 transition-colors"
            >
              + 空白頁
            </button>
            <button
              onClick={() => addPage('lined')}
              className="text-xs text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded py-1 transition-colors"
            >
              + 橫線頁
            </button>
            <button
              onClick={() => addPage('grid')}
              className="text-xs text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 rounded py-1 transition-colors"
            >
              + 方格頁
            </button>
          </div>
        </aside>

        {/* Main canvas area */}
        <main className="flex-1 overflow-auto bg-gray-200 flex items-start justify-center p-8">
          {page && (
            <DrawingCanvas
              key={page.id}
              page={page}
              pageIndex={pageIndex}
              strokes={notebook.strokes}
              settings={settings}
              scale={scale}
              onStrokeComplete={handleStrokeComplete}
              onErase={handleErase}
            />
          )}
        </main>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-center px-4 py-1 bg-white border-t border-gray-200 text-xs text-gray-400">
        第 {pageIndex + 1} 頁 / 共 {notebook.pages.length} 頁
        {' · '}
        Apple Pencil 或滑鼠繪圖
        {' · '}
        觸控平移視圖
      </div>
    </div>
  );
}
