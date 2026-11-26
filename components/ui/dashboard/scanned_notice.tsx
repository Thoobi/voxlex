import { View, Text, Pressable } from 'react-native';
import { ScanIcon, XIcon } from 'phosphor-react-native';
import { useNoticesStore } from '@/store/notices';
import { capitalizeFirst } from '@/lib/book_text';
import type { Book } from '@/service/book/books';

/**
 * Tells the user when uploaded books turned out to be scanned PDFs (text from OCR, so some of it
 * may be wrong). Shows each scanned book once, until dismissed, even if processing finished
 * while the app was closed.
 */
export default function ScannedNotice({ books }: { books: Book[] }) {
  const dismissedIds = useNoticesStore((s) => s.dismissedScannedIds);
  const dismissScanned = useNoticesStore((s) => s.dismissScanned);

  const unseen = books.filter(
    (b) => b.status === 'ready' && b.is_scanned && !dismissedIds.includes(b.id)
  );
  if (unseen.length === 0) return null;

  const title =
    unseen.length === 1
      ? `“${capitalizeFirst(unseen[0].title)}” is a scanned book`
      : `${unseen.length} of your books are scanned`;

  return (
    <View className="flex flex-row items-start gap-3 rounded-lg border border-[#FFCC00]/30 bg-[#FFCC00]/10 px-4 py-3">
      <ScanIcon size={20} color="#FFCC00" />
      <View className="flex flex-1 flex-col gap-1">
        <Text className="font-promptMedium text-sm text-white">{title}</Text>
        <Text className="font-promptLight text-xs leading-5 text-white/70">
          {unseen.length === 1 ? 'Its' : 'Their'} text was read from images of the pages, so some
          words, names or numbers may be wrong when you read or listen.
        </Text>
        {unseen.length > 1 && (
          <Text className="font-promptLight text-xs text-white/50" numberOfLines={2}>
            {unseen.map((b) => capitalizeFirst(b.title)).join(', ')}
          </Text>
        )}
      </View>
      <Pressable
        onPress={() => dismissScanned(unseen.map((b) => b.id))}
        hitSlop={12}
        accessibilityLabel="Dismiss">
        <XIcon size={18} color="#FFFFFF99" />
      </Pressable>
    </View>
  );
}
