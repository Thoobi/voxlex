import type { HighlightColor } from '@/service/reading';
import type { TextMark } from '@/service/book/books';

/** Soft backgrounds behind highlighted text, readable with white text on black */
export const HIGHLIGHT_BG: Record<HighlightColor, string> = {
  yellow: 'rgba(255, 204, 0, 0.32)',
  green: 'rgba(52, 211, 153, 0.30)',
  blue: 'rgba(96, 165, 250, 0.32)',
  pink: 'rgba(244, 114, 182, 0.32)',
};

/** Solid swatches for the colour picker */
export const HIGHLIGHT_SWATCH: Record<HighlightColor, string> = {
  yellow: '#FFCC00',
  green: '#34D399',
  blue: '#60A5FA',
  pink: '#F472B6',
};

export interface TextRange {
  start: number;
  end: number;
  color: HighlightColor;
}

export interface TextSegment {
  text: string;
  citation: boolean;
  color?: HighlightColor;
}

/**
 * Splits a paragraph at every citation-mark and highlight boundary. Overlapping highlights:
 * the one listed last wins for the overlap.
 */
export function segmentText(
  text: string,
  marks: TextMark[] = [],
  highlights: TextRange[] = []
): TextSegment[] {
  const citations = marks.filter((m) => m.type === 'citation');
  const cuts = new Set<number>([0, text.length]);
  for (const r of [...citations, ...highlights]) {
    cuts.add(Math.max(0, Math.min(text.length, r.start)));
    cuts.add(Math.max(0, Math.min(text.length, r.end)));
  }
  const points = [...cuts].sort((a, b) => a - b);

  const segments: TextSegment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    if (end <= start) continue;
    const inside = (r: { start: number; end: number }) => r.start <= start && r.end >= end;
    let color: HighlightColor | undefined;
    for (const h of highlights) if (inside(h)) color = h.color;
    segments.push({ text: text.slice(start, end), citation: citations.some(inside), color });
  }
  return segments;
}

/** Word tokens with their UTF-16 offsets, for picking a selection. Spaces aren't tokens. */
export function wordTokens(text: string): { text: string; start: number; end: number }[] {
  return [...text.matchAll(/\S+/g)].map((m) => ({
    text: m[0],
    start: m.index!,
    end: m.index! + m[0].length,
  }));
}

/** "word," → "word": what gets looked up / saved when a single word is picked */
export const cleanWord = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
