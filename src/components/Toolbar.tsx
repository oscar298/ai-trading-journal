'use client';

import { ToolSettings, ToolType } from '@/types';

const COLORS = [
  '#1a1a1a', '#2563eb', '#dc2626', '#16a34a',
  '#ca8a04', '#9333ea', '#ec4899', '#0891b2',
];

const PEN_SIZES = [2, 4, 6, 10];
const HIGHLIGHT_SIZES = [8, 14, 20, 28];

interface ToolbarProps {
  settings: ToolSettings;
  onChange: (s: Partial<ToolSettings>) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export default function Toolbar({ settings, onChange, onUndo, onRedo, canUndo, canRedo }: ToolbarProps) {
  const sizes = settings.tool === 'highlighter' ? HIGHLIGHT_SIZES : PEN_SIZES;

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-white border-b border-gray-200 flex-wrap select-none">
      {/* Tools */}
      <div className="flex items-center gap-1 border-r border-gray-200 pr-3 mr-1">
        <ToolBtn
          label="✏️ 鋼筆"
          active={settings.tool === 'pen'}
          onClick={() => onChange({ tool: 'pen' })}
        />
        <ToolBtn
          label="🖊️ 螢光"
          active={settings.tool === 'highlighter'}
          onClick={() => onChange({ tool: 'highlighter' })}
        />
        <ToolBtn
          label="⬜ 橡皮"
          active={settings.tool === 'eraser'}
          onClick={() => onChange({ tool: 'eraser' })}
        />
      </div>

      {/* Colors */}
      {settings.tool !== 'eraser' && (
        <div className="flex items-center gap-1 border-r border-gray-200 pr-3 mr-1">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => onChange({ color: c })}
              className="w-6 h-6 rounded-full border-2 transition-transform hover:scale-110"
              style={{
                backgroundColor: c,
                borderColor: settings.color === c ? '#6366f1' : 'transparent',
                boxShadow: settings.color === c ? '0 0 0 2px #6366f1' : undefined,
              }}
            />
          ))}
          <input
            type="color"
            value={settings.color}
            onChange={(e) => onChange({ color: e.target.value })}
            className="w-6 h-6 rounded cursor-pointer border border-gray-300"
            title="自訂顏色"
          />
        </div>
      )}

      {/* Size */}
      <div className="flex items-center gap-1 border-r border-gray-200 pr-3 mr-1">
        {sizes.map((s) => (
          <button
            key={s}
            onClick={() => onChange({ size: s })}
            className={`flex items-center justify-center w-8 h-8 rounded transition-colors ${
              settings.size === s ? 'bg-indigo-100 text-indigo-700' : 'hover:bg-gray-100'
            }`}
          >
            <span
              className="rounded-full bg-current inline-block"
              style={{ width: Math.min(s * 1.5, 20), height: Math.min(s * 1.5, 20) }}
            />
          </button>
        ))}
      </div>

      {/* Undo/Redo */}
      <div className="flex items-center gap-1">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          className="px-2 py-1 rounded text-sm hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="復原 (⌘Z)"
        >
          ↩
        </button>
        <button
          onClick={onRedo}
          disabled={!canRedo}
          className="px-2 py-1 rounded text-sm hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          title="重做 (⌘⇧Z)"
        >
          ↪
        </button>
      </div>
    </div>
  );
}

function ToolBtn({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
        active
          ? 'bg-indigo-600 text-white'
          : 'text-gray-600 hover:bg-gray-100'
      }`}
    >
      {label}
    </button>
  );
}
