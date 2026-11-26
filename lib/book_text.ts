import type { Chapter, ChapterSummary } from '@/service/book/books';
import { chapterBlocks } from '@/lib/clean_blocks';

// Where reading "really" starts: a preface/foreword/introduction/prologue, or chapter 1.
const START_TITLE_RE =
  /\b(preface|foreword|introduction|prologue)\b|\bchapter\s*(1|one|i)\b(?![\divx])/i;
// Front matter to skip when nothing matches the title pattern.
const FRONT_MATTER_RE =
  /\b(cover|title page|copyright|contents|table of contents|dedication|acknowledg|half[- ]title)/i;
// Anything shorter than this is probably a title page or a single heading.
const MIN_TEXT_LENGTH = 400;

/**
 * Picks the chapter to preview and start reading from: the first preface/intro/chapter 1, else
 * the first substantial chapter that isn't front matter, else the first chapter.
 */
export function pickStartChapter(chapters: ChapterSummary[]): ChapterSummary | undefined {
  if (chapters.length === 0) return undefined;
  return (
    chapters.find((c) => START_TITLE_RE.test(c.title) && c.text_length > 0) ??
    chapters.find((c) => c.text_length >= MIN_TEXT_LENGTH && !FRONT_MATTER_RE.test(c.title)) ??
    chapters[0]
  );
}

/** The opening paragraphs of a chapter, cut at a word boundary around `maxChars`. */
export function chapterSnippet(chapter: Chapter, maxChars = 420): string {
  // Display blocks (v2 as sent, older books cleaned): no page furniture; list items as lines
  const paragraphs = chapterBlocks(chapter).flatMap((b) =>
    b.type === 'list'
      ? b.items.map((item, i) => `${b.ordered ? `${(b.start ?? 1) + i}.` : '•'} ${item.text}`)
      : b.type === 'text' && b.text?.trim()
        ? [b.text.trim()]
        : []
  );
  const source = paragraphs.length ? paragraphs.join('\n\n') : chapter.content_text.trim();

  if (source.length <= maxChars) return source;
  const cut = source.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > maxChars * 0.6 ? lastSpace : maxChars).trimEnd()}…`;
}

/** Uppercase the first letter, leave the rest as-is ("the hobbit" → "The hobbit"). */
export function capitalizeFirst(text: string): string {
  const trimmed = text.trim();
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** Shown wherever a scanned PDF's text is used (backend `is_scanned`). */
export const SCANNED_NOTICE =
  'This is a scanned book. Its text was read from images of the pages, so some words, names or numbers may be wrong.';

const UUID_TITLE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UNKNOWN_AUTHOR = 'unknown author';

/** The author to show, or null for none / the backend's "Unknown Author" placeholder. */
export function displayAuthor(author: string | null | undefined): string | null {
  const a = author?.trim();
  return a && a.toLowerCase() !== UNKNOWN_AUTHOR ? a : null;
}

/**
 * True when the parser couldn't find real details: title "Untitled" or a UUID (Android's cache
 * filename, from uploads before the fix), or no real author. The details sheet asks to fix these.
 */
export function bookNeedsDetails(book: { title: string; author: string | null }): boolean {
  return titleMissing(book.title) || !displayAuthor(book.author);
}

/** The title is a placeholder: empty, "Untitled" or a UUID cache filename. */
export function titleMissing(title: string): boolean {
  const t = title.trim();
  return !t || t.toLowerCase() === 'untitled' || UUID_TITLE.test(t);
}
