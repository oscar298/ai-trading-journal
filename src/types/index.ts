export type ToolType = 'pen' | 'highlighter' | 'eraser' | 'select';

export interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
  tiltX: number;
  tiltY: number;
  timestamp: number;
}

export interface Stroke {
  id: string;
  points: StrokePoint[];
  tool: ToolType;
  color: string;
  size: number;
  opacity: number;
  pageIndex: number;
}

export interface Page {
  id: string;
  backgroundType: 'blank' | 'lined' | 'grid' | 'pdf' | 'image';
  backgroundData?: string; // base64 or URL for pdf/image
  pdfPageIndex?: number;
  width: number;
  height: number;
}

export interface Notebook {
  id: string;
  title: string;
  pages: Page[];
  strokes: Stroke[];
  createdAt: number;
  updatedAt: number;
}

export interface ToolSettings {
  tool: ToolType;
  color: string;
  size: number;
  opacity: number;
}
