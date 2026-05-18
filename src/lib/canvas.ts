import { Stroke, StrokePoint, ToolType } from '@/types';

export function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, scale = 1) {
  if (stroke.points.length === 0) return;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'highlighter') {
    ctx.globalAlpha = 0.35;
    ctx.globalCompositeOperation = 'multiply';
  } else if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = 1;
  } else {
    ctx.globalAlpha = stroke.opacity;
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.strokeStyle = stroke.tool === 'eraser' ? 'rgba(0,0,0,1)' : stroke.color;

  if (stroke.points.length === 1) {
    const p = stroke.points[0];
    const r = (stroke.size * scale * (stroke.tool === 'highlighter' ? 4 : 1) * p.pressure) / 2;
    ctx.beginPath();
    ctx.arc(p.x * scale, p.y * scale, Math.max(r, 0.5), 0, Math.PI * 2);
    ctx.fillStyle = stroke.tool === 'eraser' ? 'rgba(0,0,0,1)' : stroke.color;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x * scale, stroke.points[0].y * scale);

    for (let i = 1; i < stroke.points.length - 1; i++) {
      const curr = stroke.points[i];
      const next = stroke.points[i + 1];
      const baseSize = stroke.size * scale * (stroke.tool === 'highlighter' ? 6 : 1);
      ctx.lineWidth = Math.max(baseSize * curr.pressure, 0.5);
      const midX = (curr.x + next.x) / 2;
      const midY = (curr.y + next.y) / 2;
      ctx.quadraticCurveTo(curr.x * scale, curr.y * scale, midX * scale, midY * scale);
    }

    const last = stroke.points[stroke.points.length - 1];
    ctx.lineTo(last.x * scale, last.y * scale);
    ctx.stroke();
  }

  ctx.restore();
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  type: 'blank' | 'lined' | 'grid' | 'pdf' | 'image',
  width: number,
  height: number,
  bgImage?: HTMLImageElement
) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  if ((type === 'pdf' || type === 'image') && bgImage) {
    ctx.drawImage(bgImage, 0, 0, width, height);
    return;
  }

  if (type === 'lined') {
    ctx.strokeStyle = '#c8d8e8';
    ctx.lineWidth = 1;
    const lineSpacing = 40;
    for (let y = lineSpacing; y < height; y += lineSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    // red margin line
    ctx.strokeStyle = '#ffaaaa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(80, 0);
    ctx.lineTo(80, height);
    ctx.stroke();
  } else if (type === 'grid') {
    ctx.strokeStyle = '#d0e4f0';
    ctx.lineWidth = 1;
    const spacing = 40;
    for (let x = spacing; x < width; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = spacing; y < height; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }
}

export function getPointerPosition(
  e: PointerEvent,
  canvas: HTMLCanvasElement,
  scale: number,
  offsetX: number,
  offsetY: number
): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left - offsetX) / scale,
    y: (e.clientY - rect.top - offsetY) / scale,
  };
}

export function getStrokePressure(e: PointerEvent): number {
  if (e.pointerType === 'pen' && e.pressure > 0) return e.pressure;
  return e.buttons > 0 ? 0.5 : 0;
}
