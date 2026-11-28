import { useCallback, useMemo } from 'react';
import { usePlayerStore } from '@/store/player';
import { useChapters } from '@/hooks/books/chapters';
import { useChapter } from '@/hooks/books/chapter';
import { chapterBlocks } from '@/lib/clean_blocks';

/**
 * The player's current chapter (content + display blocks) and moves between chapters and
 * paragraphs. Shares query keys with the reader, so chapters are usually already cached.
 */
export function usePlayerChapter() {
  const currentlyPlaying = usePlayerStore((s) => s.currentlyPlaying);
  const blockIndex = usePlayerStore((s) => s.blockIndex);
  const goToChapter = usePlayerStore((s) => s.goToChapter);
  const setBlockIndex = usePlayerStore((s) => s.setBlockIndex);

  const bookId = currentlyPlaying?.id ?? null;
  const chapterIndex = currentlyPlaying?.chapterIndex ?? 1;
  const chapters = useChapters(bookId);
  const chapter = useChapter(bookId, currentlyPlaying ? chapterIndex : null);
  const chapterData = chapter.data;
  const blocks = useMemo(() => (chapterData ? chapterBlocks(chapterData) : []), [chapterData]);

  const chapterList = chapters.data;
  const total = chapterList?.length ?? currentlyPlaying?.total_chapter ?? 0;
  const hasPrevChapter = chapterIndex > 1;
  const hasNextChapter = total > 0 && chapterIndex < total;

  const goTo = useCallback(
    (index: number) => {
      if (index < 1 || index > total) return;
      const title = chapterList?.find((c) => c.chapter_index === index)?.title ?? '';
      goToChapter(index, title);
    },
    [chapterList, total, goToChapter]
  );

  /** Jumps to a paragraph, in this chapter or another one. */
  const goToBlock = useCallback(
    (toChapter: number, toBlock: number) => {
      if (toChapter !== chapterIndex) goTo(toChapter);
      setBlockIndex(Math.max(0, toBlock));
    },
    [chapterIndex, goTo, setBlockIndex]
  );

  const prevChapter = useCallback(() => goTo(chapterIndex - 1), [goTo, chapterIndex]);
  const nextChapter = useCallback(() => goTo(chapterIndex + 1), [goTo, chapterIndex]);

  /** Previous paragraph, or the start of the previous chapter from the first paragraph. */
  const prevBlock = useCallback(() => {
    if (blockIndex > 0) setBlockIndex(blockIndex - 1);
    else if (hasPrevChapter) goTo(chapterIndex - 1);
  }, [blockIndex, hasPrevChapter, chapterIndex, goTo, setBlockIndex]);

  const nextBlock = useCallback(() => {
    if (blockIndex < blocks.length - 1) setBlockIndex(blockIndex + 1);
    else if (hasNextChapter) goTo(chapterIndex + 1);
  }, [blockIndex, blocks.length, hasNextChapter, chapterIndex, goTo, setBlockIndex]);

  return {
    chapter,
    blocks,
    // Clamped: a persisted index can outlive a re-parsed chapter
    blockIndex: Math.min(blockIndex, Math.max(blocks.length - 1, 0)),
    chapterIndex,
    total,
    hasPrevChapter,
    hasNextChapter,
    prevChapter,
    nextChapter,
    prevBlock,
    nextBlock,
    goToBlock,
    setBlockIndex,
  };
}
