import { useEffect } from 'react';
import { usePlayerStore } from '@/store/player';
import { blockDurationMs } from '@/lib/read_along';
import { usePlayerChapter } from './chapter_nav';

/**
 * Moves the narrated paragraph forward while playing, at an estimated speaking pace, and on to
 * the next chapter at the end of one. Used while a chapter has no narration audio (not asked for
 * yet, still being made, or unavailable); `enabled` is false once the audio takes over.
 */
export function usePlaybackClock(enabled: boolean) {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const scrubbing = usePlayerStore((s) => s.scrubbing);
  const { blocks, blockIndex, hasNextChapter, nextBlock } = usePlayerChapter();

  const block = blocks[blockIndex];
  const isLast = blockIndex >= blocks.length - 1;

  useEffect(() => {
    if (!enabled || scrubbing || !isPlaying || !block) return;
    const timer = setTimeout(() => {
      if (isLast && !hasNextChapter) setIsPlaying(false);
      else nextBlock();
    }, blockDurationMs(block));
    return () => clearTimeout(timer);
  }, [enabled, scrubbing, isPlaying, block, isLast, hasNextChapter, nextBlock, setIsPlaying]);
}
