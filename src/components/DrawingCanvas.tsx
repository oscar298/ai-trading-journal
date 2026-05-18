'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Page, Stroke, StrokePoint, ToolSettings } from '@/types';
import { drawBackground, drawStroke, getPointerPosition, getStrokePressure } from '@/lib/canvas';

interface Props {
  page: Page;
  pageIndex: number;
  strokes: Stroke[];
  settings: ToolSettings;
  scale: number;
  onStrokeComplete: (stroke: Stroke) => void;
  onErase: (strokeIds: string[]) => void;
}

export default function DrawingCanvas({
  page,
  pageIndex,
  strokes,
  settings,
  scale,
  onStrokeComplete,
  onErase,
}: Props) {
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const strokeCanvasRef = useRef<HTMLCanvasElement>(null);
  const currentStrokeRef = useRef<StrokePoint[]>([]);
  const isDrawingRef = useRef(false);
  const bgImageRef = useRef<HTMLImageElement | null>(null);

  const W = Math.round(page.width * scale);
  const H = Math.round(page.height * scale);

  // Load background image if PDF/image
  useEffect(() => {
    if (page.backgroundData) {
      const img = new Image();
      img.onload = () => {
        bgImageRef.current = img;
        renderBackground();
      };
      img.src = page.backgroundData;
    } else {
      bgImageRef.current = null;
      renderBackground();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.backgroundData, page.backgroundType]);

  // Re-render strokes layer when strokes change
  useEffect(() => {
    renderStrokes();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, scale]);

  // Re-render background when scale changes
  useEffect(() => {
    renderBackground();
    renderStrokes();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale]);

  function renderBackground() {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawBackground(ctx, page.backgroundType, W, H, bgImageRef.current ?? undefined);
  }

  function renderStrokes() {
    const canvas = strokeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, W, H);
    strokes
      .filter((s) => s.pageIndex === pageIndex)
      .forEach((s) => drawStroke(ctx, s, scale));
  }

  const getPos = useCallback(
    (e: PointerEvent) => {
      const canvas = strokeCanvasRef.current!;
      return getPointerPosition(e, canvas, scale, 0, 0);
    },
    [scale]
  );

  const eraseAtPoint = useCallback(
    (x: number, y: number) => {
      const r = (settings.size * scale * 8) / scale;
      const toErase = strokes
        .filter((s) => s.pageIndex === pageIndex)
        .filter((s) =>
          s.points.some((p) => Math.hypot(p.x - x, p.y - y) < r)
        )
        .map((s) => s.id);
      if (toErase.length > 0) onErase(toErase);
    },
    [strokes, pageIndex, settings.size, scale, onErase]
  );

  const handlePointerDown = useCallback(
    (e: PointerEvent) => {
      // Ignore touch events from non-stylus on iPad if we can
      if (e.pointerType === 'touch') return;
      e.preventDefault();
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
      isDrawingRef.current = true;
      const pos = getPos(e);
      const pressure = getStrokePressure(e);
      currentStrokeRef.current = [
        { ...pos, pressure, tiltX: e.tiltX ?? 0, tiltY: e.tiltY ?? 0, timestamp: Date.now() },
      ];

      if (settings.tool === 'eraser') {
        eraseAtPoint(pos.x, pos.y);
      }
    },
    [getPos, settings.tool, eraseAtPoint]
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (!isDrawingRef.current) return;
      e.preventDefault();

      const pos = getPos(e);
      const pressure = getStrokePressure(e);

      if (settings.tool === 'eraser') {
        eraseAtPoint(pos.x, pos.y);
        return;
      }

      const point: StrokePoint = {
        ...pos,
        pressure,
        tiltX: e.tiltX ?? 0,
        tiltY: e.tiltY ?? 0,
        timestamp: Date.now(),
      };
      currentStrokeRef.current.push(point);

      // Draw current stroke live on stroke canvas
      const canvas = strokeCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Redraw all committed strokes + current
      ctx.clearRect(0, 0, W, H);
      strokes
        .filter((s) => s.pageIndex === pageIndex)
        .forEach((s) => drawStroke(ctx, s, scale));

      drawStroke(
        ctx,
        {
          id: 'live',
          points: currentStrokeRef.current,
          tool: settings.tool,
          color: settings.color,
          size: settings.size,
          opacity: settings.opacity,
          pageIndex,
        },
        scale
      );
    },
    [getPos, settings, strokes, pageIndex, scale, eraseAtPoint, W, H]
  );

  const handlePointerUp = useCallback(
    (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;

      const points = currentStrokeRef.current;
      currentStrokeRef.current = [];

      if (settings.tool === 'eraser' || points.length === 0) return;

      const stroke: Stroke = {
        id: crypto.randomUUID(),
        points,
        tool: settings.tool,
        color: settings.color,
        size: settings.size,
        opacity: settings.opacity,
        pageIndex,
      };
      onStrokeComplete(stroke);
    },
    [settings, pageIndex, onStrokeComplete]
  );

  useEffect(() => {
    const canvas = strokeCanvasRef.current;
    if (!canvas) return;
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);
    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [handlePointerDown, handlePointerMove, handlePointerUp]);

  const cursor =
    settings.tool === 'eraser'
      ? 'cell'
      : settings.tool === 'highlighter'
      ? 'crosshair'
      : 'crosshair';

  return (
    <div
      className="relative shadow-xl rounded-sm"
      style={{ width: W, height: H }}
    >
      <canvas
        ref={bgCanvasRef}
        width={W}
        height={H}
        className="absolute inset-0 rounded-sm"
      />
      <canvas
        ref={strokeCanvasRef}
        width={W}
        height={H}
        className="absolute inset-0 rounded-sm"
        style={{ cursor, touchAction: 'none' }}
      />
    </div>
  );
}
