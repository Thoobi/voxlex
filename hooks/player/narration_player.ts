import { useEffect, useMemo, useRef } from 'react';
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { toast } from 'sonner-native';
import { usePlayerStore } from '@/store/player';
import { useNarrateChapter, useNarrationTimings } from '@/hooks/books/narration';
import { blockAt, blockStartTimes } from '@/lib/narration_sync';
import { errorMessage } from '@/lib/errors';
import { ApiError } from '@/service/apiclient';
import { capitalizeFirst } from '@/lib/book_text';
import { usePlayerChapter } from './chapter_nav';

/** Status updates per second while playing; also how quickly the highlight follows */
const UPDATE_INTERVAL_MS = 250;
/** After a seek, ignore time updates until the audio is this close to where it was sent */
const SEEK_SETTLE_S = 1.5;

/**
 * Plays the current chapter's narration and keeps `blockIndex` in step with it. Mount once (in
 * the player).
 *
 * - Pressing play on a chapter with no narration asks the server for it (billed per character)
 *   and polls until it's ready. Meanwhile nothing moves (the play button shows a spinner); the
 *   audio then starts from the current paragraph. If it fails, playback stops.
 * - Only when the server has no narration at all (503) does `usePlaybackClock` move through the
 *   text at an estimated pace instead.
 * - Jumping to a paragraph (tap in Read Along, rewind / fast-forward) seeks the audio there.
 * - At the end of a chapter it moves on to the next one, and stops after the last.
 *
 * Returns whether narration audio is driving playback.
 */
export function useNarrationPlayer(): { hasAudio: boolean } {
  const currentlyPlaying = usePlayerStore((s) => s.currentlyPlaying);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const narrationUnavailable = usePlayerStore((s) => s.narrationUnavailable);
  const scrubbing = usePlayerStore((s) => s.scrubbing);
  const setChapterProgress = usePlayerStore((s) => s.setChapterProgress);
  const setNarrationUnavailable = usePlayerStore((s) => s.setNarrationUnavailable);
  const { chapter, blocks, blockIndex, chapterIndex, hasNextChapter, nextChapter, setBlockIndex } =
    usePlayerChapter();

  const ttsStatus = chapter.data?.tts_status;
  const audioUrl = ttsStatus === 'ready' ? (chapter.data?.audio_url ?? null) : null;
  const timings = useNarrationTimings(audioUrl ? (chapter.data?.audio_timings_url ?? null) : null);
  // Without timings the audio still plays; the highlight just doesn't follow it
  const starts = useMemo(
    () => (timings.data ? blockStartTimes(blocks, timings.data.words) : null),
    [blocks, timings.data]
  );

  const player = useAudioPlayer(null, { updateInterval: UPDATE_INTERVAL_MS });
  const status = useAudioPlayerStatus(player);
  const narrate = useNarrateChapter();

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    }).catch(() => {});
  }, []);

  // --- Ask for narration when play is pressed on a chapter that has none ---------------------
  const bookId = currentlyPlaying?.id;
  const chapterKey = bookId ? `${bookId}:${chapterIndex}` : null;
  const requestedFor = useRef<string | null>(null);
  /** A narration request is on its way, so a `failed` status is the previous attempt's */
  const requestInFlight = useRef(false);
  useEffect(() => {
    // A new press of play may retry a failed chapter
    if (!isPlaying) requestedFor.current = null;
  }, [isPlaying]);
  useEffect(() => {
    if (!isPlaying || !bookId || !chapterKey || narrationUnavailable) return;
    if (ttsStatus !== 'idle' && ttsStatus !== 'failed') return;
    if (requestedFor.current === chapterKey) return;
    requestedFor.current = chapterKey;
    requestInFlight.current = true;
    narrate.mutate(
      { bookId, index: chapterIndex },
      {
        onSettled: () => {
          requestInFlight.current = false;
        },
        onError: (err) => {
          if (err instanceof ApiError && err.statusCode === 503) {
            setNarrationUnavailable(true);
            toast('Narration isn’t available right now', {
              description: 'Following along at reading pace instead.',
            });
          } else {
            // Don't leave the play button spinning on a request that never went through
            setIsPlaying(false);
            toast.error('Couldn’t start the narration', { description: errorMessage(err) });
          }
        },
      }
    );
  }, [
    isPlaying,
    bookId,
    chapterKey,
    chapterIndex,
    ttsStatus,
    narrationUnavailable,
    narrate,
    setIsPlaying,
    setNarrationUnavailable,
  ]);

  // The narration asked for on this press failed on the server: stop, and say why
  useEffect(() => {
    if (ttsStatus !== 'failed' || !isPlaying || requestInFlight.current) return;
    if (requestedFor.current !== chapterKey) return;
    setIsPlaying(false);
    toast.error('Narration failed', {
      description: chapter.data?.tts_error ?? 'Try again in a moment.',
    });
  }, [ttsStatus, isPlaying, chapterKey, setIsPlaying, chapter.data?.tts_error]);

  // --- Load the chapter's audio ---------------------------------------------------------------
  const loadedUrl = useRef<string | null>(null);
  /** Last paragraph the audio itself moved to (vs. the listener jumping) */
  const audioBlock = useRef(-1);
  const pendingSeek = useRef(false);
  const seekTarget = useRef<number | null>(null);

  useEffect(() => {
    if (audioUrl === loadedUrl.current) return;
    loadedUrl.current = audioUrl;
    if (audioUrl) {
      player.replace({ uri: audioUrl });
      if (currentlyPlaying) {
        player.setActiveForLockScreen(true, {
          title: currentlyPlaying.chapterTitle
            ? capitalizeFirst(currentlyPlaying.chapterTitle)
            : `Chapter ${chapterIndex}`,
          artist: currentlyPlaying.author.name || undefined,
          albumTitle: capitalizeFirst(currentlyPlaying.name),
          artworkUrl: currentlyPlaying.coverUrl ?? undefined,
        });
      }
      // Start from the paragraph the listener is on, not the top
      pendingSeek.current = true;
    } else {
      player.pause();
    }
  }, [audioUrl, player, currentlyPlaying, chapterIndex]);

  // The listener moved to another paragraph: seek there
  useEffect(() => {
    if (blockIndex !== audioBlock.current) pendingSeek.current = true;
  }, [blockIndex]);

  useEffect(() => {
    // While the seek bar is dragged, seek once it's let go
    if (scrubbing || !audioUrl || !status.isLoaded || !starts || !pendingSeek.current) return;
    pendingSeek.current = false;
    const target = starts[blockIndex] ?? 0;
    audioBlock.current = blockIndex;
    seekTarget.current = target;
    player.seekTo(target).catch(() => {});
  }, [scrubbing, audioUrl, status.isLoaded, starts, blockIndex, player]);

  // --- Play / pause ---------------------------------------------------------------------------
  useEffect(() => {
    if (!audioUrl || !status.isLoaded) return;
    if (isPlaying) player.play();
    else player.pause();
  }, [isPlaying, audioUrl, status.isLoaded, player]);

  // --- Follow the audio with the highlighted paragraph ----------------------------------------
  useEffect(() => {
    if (scrubbing || !audioUrl || !starts || !status.isLoaded || pendingSeek.current) return;
    if (seekTarget.current !== null) {
      if (Math.abs(status.currentTime - seekTarget.current) > SEEK_SETTLE_S) return;
      seekTarget.current = null;
    }
    const index = blockAt(starts, status.currentTime);
    if (index !== audioBlock.current) {
      audioBlock.current = index;
      setBlockIndex(index);
    }
  }, [scrubbing, status.currentTime, status.isLoaded, audioUrl, starts, setBlockIndex]);

  // --- Seek bar position ----------------------------------------------------------------------
  // By paragraph (what dragging moves through), smooth within one while its audio plays
  useEffect(() => {
    if (scrubbing || !blocks.length) return;
    let within = 0;
    if (audioUrl && starts && status.isLoaded) {
      const from = starts[blockIndex] ?? 0;
      const to = starts[blockIndex + 1] ?? status.duration ?? from;
      within = to > from ? Math.min(1, Math.max(0, (status.currentTime - from) / (to - from))) : 0;
    }
    setChapterProgress((blockIndex + within) / blocks.length);
  }, [
    scrubbing,
    blocks.length,
    blockIndex,
    audioUrl,
    starts,
    status.isLoaded,
    status.currentTime,
    status.duration,
    setChapterProgress,
  ]);

  // --- End of chapter -------------------------------------------------------------------------
  useEffect(() => {
    if (!status.didJustFinish || !audioUrl) return;
    if (hasNextChapter) nextChapter();
    else setIsPlaying(false);
  }, [status.didJustFinish, audioUrl, hasNextChapter, nextChapter, setIsPlaying]);

  return { hasAudio: !!audioUrl };
}
