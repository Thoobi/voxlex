import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FileArrowUpIcon } from 'phosphor-react-native';
import { usePickAndUploadBook } from '@/hooks/extract/pick_and_upload';

interface BookUploadProps {
  /** Card width in px (height follows the book cover ratio). Defaults to the original size. */
  width?: number;
}

// Original card size (w-36 × h-44) when no width is passed
const DEFAULT_WIDTH = 144;
const DEFAULT_HEIGHT = 176;

export default function BookUpload({ width }: BookUploadProps = {}) {
  const { pickAndUpload: handlePickDocument, isUploading: isPending } = usePickAndUploadBook();

  // Always an explicit size so the card never shrinks/grows with its content (e.g. the spinner).
  const cardWidth = width ?? DEFAULT_WIDTH;
  const cardHeight = width ? width * 1.4 : DEFAULT_HEIGHT;

  return (
    <Pressable
      onPress={handlePickDocument}
      disabled={isPending}
      style={{ width: cardWidth, height: cardHeight }}
      className="flex flex-col items-center justify-center overflow-hidden rounded-lg border border-base-border px-2">
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        start={{ x: 0.2, y: 3 }}
        end={{ x: 0.2, y: 0 }}
        style={{
          borderRadius: 8,
        }}
        className="absolute left-0 right-0 top-0 h-full"
      />
      {isPending ? (
        <View className="flex flex-col items-center justify-center gap-2">
          <ActivityIndicator size="small" color="#FFFFFF" />
          <Text className="text-center font-promptLight text-xs text-white/80">Uploading…</Text>
        </View>
      ) : (
        <View className="flex flex-col items-center justify-center gap-2">
          <FileArrowUpIcon size={32} color={'#4F4F4F'} weight="regular" />
          <Text className="text-center font-promptLight text-xs text-white/80">
            Select Ebook, Epub, PDF, Mobi, File
          </Text>
        </View>
      )}
    </Pressable>
  );
}
