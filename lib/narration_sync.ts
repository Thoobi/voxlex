import type { DisplayBlock } from '@/lib/clean_blocks';
import type { NarrationWord } from '@/service/book/books';
import { blockText } from '@/lib/read_along';

/** "Hello," / "hello" / "HELLO!" all match */
const normalize = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Words of narration to search ahead for a block's opening words */
const SEARCH_WINDOW = 400;
/** Opening words that must match to place a block */
const MATCH_WORDS = 3;

/**
 * When each display block starts in the narration, in seconds.
 *
 * The narration reads `content_text`, while the app shows cleaned display blocks (page furniture
 * removed, lists rebuilt), so offsets don't line up. Instead each block's opening words are found
 * in the narrated words, in order. Blocks that can't be placed (figures, or text the narration
 * skips) take the next placed block's start, so they're passed over rather than lingered on.
 */
export function blockStartTimes(blocks: DisplayBlock[], words: NarrationWord[]): number[] {
  const spoken = words
    .map((w) => ({ token: normalize(w.text), start: w.start }))
    .filter((w) => w.token);
  const starts: (number | null)[] = [];
  let pos = 0;

  for (const block of blocks) {
    const tokens = blockText(block).split(/\s+/).map(normalize).filter(Boolean);
    if (!tokens.length) {
      starts.push(null);
      continue;
    }
    const need = Math.min(MATCH_WORDS, tokens.length);
    let found = -1;
    const end = Math.min(spoken.length - need + 1, pos + SEARCH_WINDOW);
    for (let i = pos; i < end && found === -1; i++) {
      let match = true;
      for (let j = 0; j < need; j++) {
        if (spoken[i + j].token !== tokens[j]) {
          match = false;
          break;
        }
      }
      if (match) found = i;
    }
    if (found === -1) {
      starts.push(null);
      continue;
    }
    starts.push(spoken[found].start);
    // Not the full length: the narration can drop a few words the block shows
    pos = found + Math.max(1, Math.floor(tokens.length * 0.8));
  }

  // Unplaced blocks take the next placed start; trailing ones the end of the narration
  let next = words.length ? words[words.length - 1].end : 0;
  const result = new Array<number>(starts.length);
  for (let i = starts.length - 1; i >= 0; i--) {
    next = starts[i] ?? next;
    result[i] = next;
  }
  // Keep it non-decreasing, so a bad match can't send time backwards
  for (let i = 1; i < result.length; i++) result[i] = Math.max(result[i], result[i - 1]);
  return result;
}

/** The block being narrated at `seconds`: the last one that has started. */
export function blockAt(starts: number[], seconds: number): number {
  let index = 0;
  for (let i = 0; i < starts.length; i++) {
    if (starts[i] <= seconds + 0.05) index = i;
    else break;
  }
  return index;
}
