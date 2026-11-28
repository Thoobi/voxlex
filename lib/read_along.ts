import type { DisplayBlock } from '@/lib/clean_blocks';

/** Spoken-ish text of a block: what a quote saves and what the read-along pace is based on. */
export function blockText(block: DisplayBlock): string {
  switch (block.type) {
    case 'heading':
    case 'text':
      return block.text ?? '';
    case 'list':
      return block.items.map((item) => item.text).join('\n');
    case 'code':
    case 'footnote':
      return block.text;
    case 'image':
      return block.caption ?? '';
    case 'math':
      return block.spoken ?? '';
    default: {
      const text = (block as { text?: unknown }).text;
      return typeof text === 'string' ? text : '';
    }
  }
}

/** Typical narration pace. Swap for real audio timings when the API has them. */
const WORDS_PER_MINUTE = 150;
const MIN_BLOCK_MS = 1500;
/** Pause on a figure / icon / anything without words */
const NO_TEXT_MS = 2500;

/** Estimated time the narration spends on a block. */
export function blockDurationMs(block: DisplayBlock): number {
  const words = blockText(block).split(/\s+/).filter(Boolean).length;
  if (!words) return NO_TEXT_MS;
  return Math.max(MIN_BLOCK_MS, (words / WORDS_PER_MINUTE) * 60_000);
}
