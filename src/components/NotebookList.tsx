'use client';

import { useState } from 'react';
import { Notebook } from '@/types';
import { createNotebook, createBlankPage, createLinedPage, createGridPage, deleteNotebook, saveNotebook } from '@/lib/storage';

interface Props {
  notebooks: Notebook[];
  onOpen: (nb: Notebook) => void;
  onRefresh: () => void;
}

export default function NotebookList({ notebooks, onOpen, onRefresh }: Props) {
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState('');
  const [bgType, setBgType] = useState<'blank' | 'lined' | 'grid'>('lined');

  const handleCreate = async () => {
    if (!title.trim()) return;
    const page =
      bgType === 'lined'
        ? createLinedPage()
        : bgType === 'grid'
        ? createGridPage()
        : createBlankPage();
    const nb = createNotebook(title.trim(), page);
    await saveNotebook(nb);
    setTitle('');
    setCreating(false);
    onRefresh();
    onOpen(nb);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm('確定要刪除這本筆記本嗎？')) return;
    await deleteNotebook(id);
    onRefresh();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      <div className="max-w-4xl mx-auto px-6 py-12">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">手寫筆記本</h1>
            <p className="text-gray-500 mt-1 text-sm">支援 iPad Apple Pencil 書寫 · PDF 上傳與批注</p>
          </div>
          <button
            onClick={() => setCreating(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium shadow-sm"
          >
            + 新增筆記本
          </button>
        </div>

        {/* Create dialog */}
        {creating && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm mx-4">
              <h2 className="text-xl font-semibold text-gray-800 mb-5">新增筆記本</h2>
              <input
                type="text"
                placeholder="筆記本名稱"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                autoFocus
              />
              <div className="mb-6">
                <p className="text-xs text-gray-500 mb-2">頁面樣式</p>
                <div className="flex gap-2">
                  {(['blank', 'lined', 'grid'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setBgType(t)}
                      className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                        bgType === t
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {t === 'blank' ? '空白' : t === 'lined' ? '橫線' : '方格'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setCreating(false)}
                  className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  取消
                </button>
                <button
                  onClick={handleCreate}
                  disabled={!title.trim()}
                  className="flex-1 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-40 transition-colors"
                >
                  建立
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Notebook grid */}
        {notebooks.length === 0 ? (
          <div className="text-center py-24 text-gray-400">
            <div className="text-6xl mb-4">📓</div>
            <p className="text-lg">還沒有筆記本</p>
            <p className="text-sm mt-1">點擊「新增筆記本」開始書寫</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {notebooks
              .slice()
              .sort((a, b) => b.updatedAt - a.updatedAt)
              .map((nb) => (
                <button
                  key={nb.id}
                  onClick={() => onOpen(nb)}
                  className="group relative bg-white rounded-xl shadow-sm border border-gray-200 p-5 text-left hover:shadow-md hover:border-indigo-300 transition-all"
                >
                  <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center mb-3 text-xl">
                    📓
                  </div>
                  <p className="font-medium text-gray-800 text-sm truncate">{nb.title}</p>
                  <p className="text-xs text-gray-400 mt-1">
                    {nb.pages.length} 頁 · {new Date(nb.updatedAt).toLocaleDateString('zh-TW')}
                  </p>
                  <button
                    onClick={(e) => handleDelete(nb.id, e)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 transition-all text-lg leading-none"
                  >
                    ×
                  </button>
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
