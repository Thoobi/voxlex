import { View, Text, Pressable } from 'react-native';
import { useMemo, useState } from 'react';
import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { PersistentSheet } from '@/components/ui/custom/persistent_sheet';
import { useRouter } from 'expo-router';
import { toast } from 'sonner-native';
import { BookOpenTextIcon, BookmarkSimpleIcon, TrashIcon, XIcon } from 'phosphor-react-native';
import {
  useCreateHighlight,
  useDeleteHighlight,
  useSaveWord,
  useUpdateHighlight,
} from '@/hooks/reading/reading';
import { HIGHLIGHT_BG, HIGHLIGHT_SWATCH, cleanWord, wordTokens } from '@/lib/highlights';
import { errorMessage } from '@/lib/errors';
import { HIGHLIGHT_COLORS, type Highlight, type HighlightColor } from '@/service/reading';
import { DefinitionCard } from './definition_card';

interface SelectionContentProps {
  bookId: string;
  chapterIndex: number;
  blockIndex: number;
  /** The paragraph's text (list items joined by newlines) */
  text: string;
  /** Only plain paragraphs can be highlighted; a word in any block can be looked up */
  canHighlight: boolean;
  /** This paragraph's saved highlights */
  highlights: Highlight[];
  onStopHere: () => void;
}

interface SelectionSheetProps extends SelectionContentProps {
  open: boolean;
  /** Called once the sheet is closed (swipe, backdrop, Android back, ×) */
  onClose: () => void;
}

const SNAP_POINTS = ['60%', '92%'];

/**
 * A paragraph opened for selection: tap a word, or tap two words to select everything between,
 * then highlight it, look a word up in the dictionary and save it to the word bank, or mark
 * "I stopped here".
 *
 * Created on first use and then slid in and out, so opening it again is instant. Each paragraph
 * gets fresh content (keyed), so the selection never carries over.
 */
export default function SelectionSheet({ open, onClose, ...content }: SelectionSheetProps) {
  return (
    <PersistentSheet
      open={open}
      onClose={onClose}
      snapPoints={SNAP_POINTS}
      backdropOpacity={0.6}
      handleColor="#A0A0A0">
      <SelectionContent
        key={`${content.chapterIndex}-${content.blockIndex}`}
        {...content}
        onRequestClose={onClose}
      />
    </PersistentSheet>
  );
}

type Range = { first: number; last: number };

function SelectionContent({
  bookId,
  chapterIndex,
  blockIndex,
  text,
  canHighlight,
  highlights,
  onStopHere,
  onRequestClose,
}: SelectionContentProps & { onRequestClose: () => void }) {
  const router = useRouter();

  const tokens = useMemo(() => wordTokens(text), [text]);
  const [range, setRange] = useState<Range | null>(null);
  /** Word whose dictionary entry is showing */
  const [lookupWord, setLookupWord] = useState<string | null>(null);

  // --- Selection ------------------------------------------------------------------------------
  const tapWord = (i: number) => {
    setLookupWord(null);
    if (!range || range.first !== range.last) return setRange({ first: i, last: i });
    if (range.first === i) return setRange(null);
    setRange({ first: Math.min(range.first, i), last: Math.max(range.first, i) });
  };

  const start = range ? tokens[range.first].start : 0;
  const end = range ? tokens[range.last].end : 0;
  const selected = range ? text.slice(start, end) : '';
  const singleWord = !!range && range.first === range.last;
  const word = singleWord ? cleanWord(selected) : '';
  // A saved highlight covering the whole selection: recolour or remove it
  const existing = range ? highlights.find((h) => h.start <= start && h.end >= end) : undefined;

  // --- Actions --------------------------------------------------------------------------------
  const createHighlight = useCreateHighlight();
  const updateHighlight = useUpdateHighlight();
  const deleteHighlight = useDeleteHighlight();
  const saveWord = useSaveWord();

  const highlightError = (err: Error) =>
    toast.error('Couldn’t save the highlight', { description: errorMessage(err) });

  const pickColor = (color: HighlightColor) => {
    if (!range) return;
    if (existing) {
      if (existing.color !== color) {
        updateHighlight.mutate({ highlight: existing, color }, { onError: highlightError });
      }
      return;
    }
    createHighlight.mutate(
      {
        bookId,
        chapter_index: chapterIndex,
        block_index: blockIndex,
        start,
        end,
        text: selected.slice(0, 5000),
        color,
      },
      { onSuccess: () => setRange(null), onError: highlightError }
    );
  };

  const removeHighlight = () => {
    if (!existing) return;
    deleteHighlight.mutate(existing, {
      onSuccess: () => setRange(null),
      onError: (err) =>
        toast.error('Couldn’t remove the highlight', { description: errorMessage(err) }),
    });
  };

  const addToWordBank = (definition: string) => {
    if (!word) return;
    saveWord.mutate(
      {
        word,
        definition: definition.slice(0, 2000),
        context_snippet: sentenceAround(text, start, end),
        book_id: bookId,
        chapter_index: chapterIndex,
        block_index: blockIndex,
      },
      {
        onSuccess: () =>
          toast.success(`“${word}” saved to your word bank`, {
            action: { label: 'View', onClick: () => router.push('/word_bank') },
          }),
        onError: (err) => toast.error('Couldn’t save the word', { description: errorMessage(err) }),
      }
    );
  };

  // --- Paragraph with tappable words ----------------------------------------------------------
  const paragraph = useMemo(() => {
    const parts: { key: string; text: string; token?: number; bg?: string }[] = [];
    let pos = 0;
    tokens.forEach((t, i) => {
      if (t.start > pos) parts.push({ key: `s${i}`, text: text.slice(pos, t.start) });
      // Colour a word by the saved highlight it starts in (the latest one if they overlap)
      const color = highlights.findLast((h) => h.start <= t.start && h.end > t.start)?.color;
      parts.push({ key: `w${i}`, text: t.text, token: i, bg: color && HIGHLIGHT_BG[color] });
      pos = t.end;
    });
    if (pos < text.length) parts.push({ key: 'tail', text: text.slice(pos) });
    return parts;
  }, [tokens, text, highlights]);

  const isSelected = (i: number) => !!range && i >= range.first && i <= range.last;

  return (
    <BottomSheetScrollView
      contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 48, gap: 20 }}>
      <View className="flex flex-row items-start justify-between gap-3">
        <Text className="flex-1 font-promptLight text-xs text-white/50">
          Tap a word, or tap two words to select everything between.
        </Text>
        <Pressable onPress={() => onRequestClose()} hitSlop={12} accessibilityLabel="Close">
          <XIcon color="rgba(255,255,255,0.6)" size={18} />
        </Pressable>
      </View>

      <Text className="font-promptLight text-lg/8 text-white/85">
        {paragraph.map((p) =>
          p.token === undefined ? (
            p.text
          ) : (
            <Text
              key={p.key}
              onPress={() => tapWord(p.token!)}
              style={{
                backgroundColor: isSelected(p.token)
                  ? 'rgba(255,255,255,0.22)'
                  : (p.bg ?? 'transparent'),
                color: isSelected(p.token) ? '#FFFFFF' : undefined,
              }}>
              {p.text}
            </Text>
          )
        )}
      </Text>

      {range && (
        <View className="flex flex-col gap-4">
          {canHighlight && (
            <View className="flex flex-row items-center gap-3">
              <Text className="font-promptRegular text-xs text-white/50">
                {existing ? 'Highlight' : 'Highlight in'}
              </Text>
              {HIGHLIGHT_COLORS.map((color) => (
                <Pressable
                  key={color}
                  onPress={() => pickColor(color)}
                  accessibilityLabel={`Highlight ${color}`}
                  className="h-7 w-7 rounded-full"
                  style={{
                    backgroundColor: HIGHLIGHT_SWATCH[color],
                    borderWidth: existing?.color === color ? 2 : 0,
                    borderColor: '#FFFFFF',
                  }}
                />
              ))}
              {existing && (
                <Pressable
                  onPress={removeHighlight}
                  hitSlop={8}
                  accessibilityLabel="Remove highlight"
                  className="ml-auto flex flex-row items-center gap-1.5">
                  <TrashIcon color="rgba(255,255,255,0.6)" size={16} />
                  <Text className="font-promptLight text-xs text-white/60">Remove</Text>
                </Pressable>
              )}
            </View>
          )}

          <View className="flex flex-row flex-wrap gap-2">
            {singleWord && !!word && (
              <ActionPill
                icon={<BookOpenTextIcon color="#0a0a0a" size={16} weight="fill" />}
                label={`Define “${word}”`}
                onPress={() => setLookupWord(word)}
                primary
              />
            )}
            <ActionPill
              icon={<BookmarkSimpleIcon color="#E3E3E3" size={16} />}
              label="I stopped here"
              onPress={() => {
                onStopHere();
                onRequestClose();
              }}
            />
          </View>
        </View>
      )}

      {!range && (
        <ActionPill
          icon={<BookmarkSimpleIcon color="#E3E3E3" size={16} />}
          label="I stopped here"
          onPress={() => {
            onStopHere();
            onRequestClose();
          }}
        />
      )}

      {lookupWord && (
        <DefinitionCard
          key={lookupWord}
          word={lookupWord}
          saving={saveWord.isPending}
          onSave={addToWordBank}
        />
      )}
    </BottomSheetScrollView>
  );
}

function ActionPill({
  icon,
  label,
  onPress,
  primary,
}: {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`flex flex-row items-center gap-2 self-start rounded-full px-4 py-2.5 ${
        primary ? 'bg-[#FFCC00]' : 'bg-white/10'
      }`}>
      {icon}
      <Text
        className={`max-w-[220px] font-promptRegular text-sm ${primary ? 'text-[#0a0a0a]' : 'text-[#E3E3E3]'}`}
        numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** The sentence containing [start, end), for the word bank's context line */
function sentenceAround(text: string, start: number, end: number): string {
  const before = text.slice(0, start);
  const from = Math.max(
    before.lastIndexOf('. '),
    before.lastIndexOf('! '),
    before.lastIndexOf('? '),
    before.lastIndexOf('\n')
  );
  const after = text.slice(end).search(/[.!?](\s|$)|\n/);
  const to = after === -1 ? text.length : end + after + 1;
  return text
    .slice(from === -1 ? 0 : from + 1, to)
    .trim()
    .slice(0, 1000);
}
