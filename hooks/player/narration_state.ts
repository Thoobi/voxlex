import { usePlayerStore } from '@/store/player';
import { usePlayerChapter } from './chapter_nav';

/**
 * Play was pressed but the chapter's narration isn't playable yet (not asked for, queued or being
 * made). The play buttons show a spinner, and nothing moves until the audio arrives.
 */
export function useNarrationPreparing(): boolean {
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const narrationUnavailable = usePlayerStore((s) => s.narrationUnavailable);
  const { chapter } = usePlayerChapter();
  const status = chapter.data?.tts_status;
  return (
    isPlaying &&
    !narrationUnavailable &&
    !!chapter.data &&
    status !== 'ready' &&
    status !== 'failed'
  );
}
