import type { Block, Chapter, TextMark } from '@/service/book/books';

/**
 * Cleans PDF-extracted chapter blocks for display. In PDF books each `text` block is roughly one
 * page, so it carries page furniture and loses structure:
 *
 *   "…three parts: 1. In Part I, we… 2. In Part II… • First bullet • Second bullet …
 *    this book is for you. xiv | About this Book"
 *
 * This pass:
 *  1. strips running headers/footers ("xiv | About this Book", "Chapter 1: … | 3", trailing "xiii")
 *  2. joins a sentence split across two pages back into one block
 *  3. removes line-break hyphens (U+2010 "dis‐tributed" → "distributed"; real "-" is kept)
 *  4. splits inline "•" bullets and inline "1. 2. 3." numbering into real list blocks
 *
 * Ideally the backend would emit a `list` block and page-free paragraphs; until then the reader
 * renders these display blocks.
 */

/** Old-book output uses the same shapes as the backend's blocks_version 2. */
export type DisplayBlock = Block;

const PAGE_NO = String.raw`(?:\d{1,4}|[ivxlcdm]{1,7})`;
// Running header/footer text: no sentence punctuation, reasonably short
const RUNNING_TITLE = String.raw`[^|.!?•]{2,90}?`;

// "xiv | About this Book" / "4 | Chapter 1: Reliable…" at the end of a page
const FOOTER_NUM_FIRST = new RegExp(String.raw`\s+${PAGE_NO}\s*\|\s*${RUNNING_TITLE}\s*$`, 'i');
// "About this Book | xv" / "Chapter 1: Reliable… | 3" at the end of a page
const FOOTER_TITLE_FIRST = new RegExp(String.raw`\s+${RUNNING_TITLE}\s*\|\s*${PAGE_NO}\s*$`, 'i');
// Same furniture at the start of a page (running headers)
const HEADER_NUM_FIRST = new RegExp(
  String.raw`^\s*${PAGE_NO}\s*\|\s*${RUNNING_TITLE}\s+(?=[A-Z“"(])`,
  'i'
);
const HEADER_TITLE_FIRST = new RegExp(String.raw`^\s*${RUNNING_TITLE}\s*\|\s*${PAGE_NO}\s+`, 'i');
// A bare lowercase roman page number glued to the end ("…the speed at xiii")
const TRAILING_ROMAN = /(?<=[a-z,;])\s+[ivxlc]{2,7}\s*$/;

/** Removes running headers/footers and page numbers from one page's text. */
export function stripPageFurniture(text: string): string {
  let out = text;
  // Footers can stack ("… end of text xiv | About this Book"), so apply until stable
  for (let i = 0; i < 2; i++) {
    out = out
      .replace(FOOTER_NUM_FIRST, '')
      .replace(FOOTER_TITLE_FIRST, '')
      .replace(TRAILING_ROMAN, '')
      .replace(HEADER_NUM_FIRST, '')
      .replace(HEADER_TITLE_FIRST, '');
  }
  return out.trim();
}

/** "dis‐tributed" → "distributed": U+2010 between letters is a PDF line-break hyphen. */
export const dehyphenate = (text: string) => text.replace(/(?<=\p{L})‐(?=\p{L})/gu, '');

// A closing ")" doesn't end a sentence ("…problems (Chapter 8)" + "and what it means…")
const ENDS_SENTENCE = /[.!?:;”"]\s*$/;
const STARTS_LOWERCASE = /^\s*\p{Ll}/u;

/** Joins text blocks where a sentence runs over a page break. */
function joinPageBreaks(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (const block of blocks) {
    const prev = out[out.length - 1];
    if (
      block.type === 'text' &&
      prev?.type === 'text' &&
      prev.text &&
      block.text &&
      (!ENDS_SENTENCE.test(prev.text) || STARTS_LOWERCASE.test(block.text))
    ) {
      out[out.length - 1] = { ...prev, text: `${prev.text} ${block.text}` };
    } else {
      out.push(block);
    }
  }
  return out;
}

// " • item" anywhere in the text
const BULLET_SPLIT = /\s*•\s+/;
// "…parts: 1. In Part I" / "…(Chapter 9). 3. In Part III": a number after sentence-ending
// punctuation (or at the start), followed by a capitalised word
const NUMBERED_ITEM = /(?:^|(?<=[.:!?)]\s))(\d{1,2})\.\s+(?=[A-Z“"])/g;

type ListItem = { text: string; /** printed number, for ordered lists */ n?: number };

const SENTENCE_BREAK = /(?<=[.!?”"](?:\s*\[\d[\d,\s–-]*\])?)\s+(?=[A-Z“"(])/;

/** Cuts `text` at the last sentence boundary that keeps it within `limit` (≥ 1 sentence). */
function cutAtSentence(text: string, limit: number): { kept: string; rest: string } {
  const sentences = text.split(SENTENCE_BREAK);
  let kept = sentences[0];
  let i = 1;
  while (i < sentences.length && kept.length + sentences[i].length + 1 <= limit) {
    kept += ` ${sentences[i]}`;
    i++;
  }
  return { kept, rest: sentences.slice(i).join(' ') };
}

/**
 * The PDF text doesn't mark where a list ends, so prose after a list gets glued onto an item
 * (and separate lists on one page merge). Items in a list are similar in length, so an item that
 * grows well past the typical length is cut at a sentence boundary: the rest becomes a
 * paragraph, and any following items start a new list.
 */
const toItem = (i: ListItem) => ({ text: i.text, marks: citationMarks(i.text) });

function listBlocks(lead: string, ordered: boolean, rawItems: ListItem[]): DisplayBlock[] {
  const items = rawItems.filter((i) => i.text);
  const lengths = items.map((i) => i.text.length).sort((a, b) => a - b);
  const median = lengths.length ? lengths[Math.floor(lengths.length / 2)] : 0;
  const limit = Math.max(median * 2, 160);

  const blocks: DisplayBlock[] = [];
  if (lead) blocks.push(textBlock(lead));
  let current: ListItem[] = [];
  const flushList = () => {
    if (!current.length) return;
    blocks.push(
      ordered
        ? { type: 'list', ordered: true, start: current[0].n ?? 1, items: current.map(toItem) }
        : { type: 'list', items: current.map(toItem) }
    );
    current = [];
  };

  for (const item of items) {
    if (item.text.length <= limit) {
      current.push(item);
      continue;
    }
    const { kept, rest } = cutAtSentence(item.text, limit);
    current.push({ ...item, text: kept });
    if (rest) {
      flushList();
      blocks.push(textBlock(rest));
    }
  }
  flushList();
  return blocks;
}

/** Splits one paragraph with inline list markers into paragraph / list blocks. */
function splitInlineLists(text: string): DisplayBlock[] {
  // Bullets: "lead text • a • b • c"
  if (BULLET_SPLIT.test(text)) {
    const [lead, ...items] = text.split(BULLET_SPLIT);
    return listBlocks(
      lead.trim(),
      false,
      items.map((t) => ({ text: t.trim() }))
    );
  }

  // Numbering: "lead 1. a 2. b" (only when the numbers count up, to avoid "version 2." etc.)
  const matches = [...text.matchAll(NUMBERED_ITEM)];
  if (matches.length === 0) return [textBlock(text)];
  const numbers = matches.map((m) => Number(m[1]));
  const sequential = numbers.every((n, i) => i === 0 || n === numbers[i - 1] + 1);
  if (!sequential) return [textBlock(text)];

  const items = matches.map((m, i) => {
    const start = m.index! + m[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index! : text.length;
    return { n: Number(m[1]), text: text.slice(start, end).trim() };
  });
  return listBlocks(text.slice(0, matches[0].index).trim(), true, items);
}

/** Display-ready blocks for the reader (and the details-sheet snippet). */
export function cleanBlocks(blocks: Block[]): DisplayBlock[] {
  const cleaned = blocks
    .map((b) => (b.type === 'text' && b.text ? { ...b, text: stripPageFurniture(b.text) } : b))
    .filter((b) => b.type !== 'text' || !!b.text);

  const split = joinPageBreaks(cleaned).flatMap((b): DisplayBlock[] =>
    b.type === 'text' && b.text ? splitInlineLists(dehyphenate(b.text)) : [b]
  );

  // A list that runs over a page break comes out as two neighbouring lists: merge them
  const merged: DisplayBlock[] = [];
  for (const b of split) {
    const prev = merged[merged.length - 1];
    if (b.type === 'list' && prev?.type === 'list' && !!prev.ordered === !!b.ordered) {
      merged[merged.length - 1] = { ...prev, items: [...prev.items, ...b.items] };
    } else {
      merged.push(b);
    }
  }
  return merged;
}

// "[2]", "[3, 4]", "[5–7]", not right after a letter/digit (code like a[3])
const CITATION_RE = /(?<![\p{L}\p{N}])\[\d{1,3}(?:\s*[,–-]\s*\d{1,3})*\]/gu;

/** Citation marks for old books, in the backend's TextMark shape (UTF-16 offsets). */
export function citationMarks(text: string): TextMark[] {
  return [...text.matchAll(CITATION_RE)].map((m) => ({
    type: 'citation',
    start: m.index!,
    end: m.index! + m[0].length,
  }));
}

const textBlock = (text: string): DisplayBlock => ({
  type: 'text',
  text,
  marks: citationMarks(text),
});

/** Splits text into plain and marked parts using the block's marks (sorted, non-overlapping). */
export function splitByMarks(
  text: string,
  marks: TextMark[] = []
): { text: string; mark?: TextMark }[] {
  const parts: { text: string; mark?: TextMark }[] = [];
  let pos = 0;
  for (const mark of [...marks].sort((a, b) => a.start - b.start)) {
    if (mark.start < pos || mark.end > text.length) continue;
    if (mark.start > pos) parts.push({ text: text.slice(pos, mark.start) });
    parts.push({ text: text.slice(mark.start, mark.end), mark });
    pos = mark.end;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos) });
  return parts;
}

/**
 * Reader-ready blocks: blocks_version 2 chapters come structured from the backend; older ones
 * (per-page PDF text) go through the cleaner above.
 */
export function chapterBlocks(chapter: Chapter): DisplayBlock[] {
  if ((chapter.blocks_version ?? 1) >= 2) return chapter.blocks ?? [];
  return cleanBlocks(chapter.blocks ?? []);
}
