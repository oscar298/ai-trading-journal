'use client';

import { useEffect, useRef } from 'react';
import { Page, Stroke } from '@/types';
import { drawBackground, drawStroke } from '@/lib/canvas';

interface Props {
  page: Page;
  strokes: Stroke[];
  pageIndex: number;
  isActive: boolean;
  onClick: () => void;
}

export default function PageThumbnail({ page, strokes, pageIndex, isActive, onClick }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scale = 120 / page.width;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = 120;
    canvas.height = Math.round(page.height * scale);

    ctx.save();
    ctx.scale(scale, scale);

    if (page.backgroundData) {
      const img = new Image();
      img.onload = () => {
        drawBackground(ctx, page.backgroundType, page.width, page.height, img);
        strokes.filter((s) => s.pageIndex === pageIndex).forEach((s) => drawStroke(ctx, s));
      };
      img.src = page.backgroundData;
    } else {
      drawBackground(ctx, page.backgroundType, page.width, page.height);
      strokes.filter((s) => s.pageIndex === pageIndex).forEach((s) => drawStroke(ctx, s));
    }

    ctx.restore();
  }, [page, strokes, pageIndex, scale]);

  return (
    <button
      onClick={onClick}
      className={`relative flex flex-col items-center gap-1 p-1 rounded transition-all ${
        isActive ? 'bg-indigo-100 ring-2 ring-indigo-500' : 'hover:bg-gray-100'
      }`}
    >
      <canvas
        ref={canvasRef}
        className="rounded shadow-sm border border-gray-200 bg-white"
        style={{ width: 80, height: Math.round(page.height * (80 / page.width)) }}
      />
      <span className="text-xs text-gray-500">{pageIndex + 1}</span>
    </button>
  );
}
