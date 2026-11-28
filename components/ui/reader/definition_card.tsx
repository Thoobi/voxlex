import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { useAudioPlayer } from 'expo-audio';
import { BookBookmarkIcon, SpeakerHighIcon } from 'phosphor-react-native';
import { useDictionary } from '@/hooks/reading/reading';
import { errorMessage } from '@/lib/errors';
import { ApiError } from '@/service/apiclient';

/** Parts of speech and definitions shown per word, so the card stays readable */
const MAX_MEANINGS = 3;
const MAX_DEFINITIONS = 3;

/**
 * Dictionary entry for one word: pronunciation (with audio), meanings by part of speech, and
 * "Save to word bank" with the definition the reader picked (the first one unless they tap
 * another).
 */
export function DefinitionCard({
  word,
  saving,
  onSave,
}: {
  word: string;
  saving: boolean;
  onSave: (definition: string) => void;
}) {
  const entry = useDictionary(word);
  // "meaningIndex:definitionIndex"
  const [picked, setPicked] = useState('0:0');
  const player = useAudioPlayer(entry.data?.audio_url ?? null);

  if (entry.isPending) {
    return (
      <Card>
        <View className="flex flex-row items-center gap-3 py-2">
          <ActivityIndicator color="#FFCC00" size="small" />
          <Text className="font-promptLight text-sm text-white/60">Looking up “{word}”…</Text>
        </View>
      </Card>
    );
  }

  if (entry.isError) {
    const status = entry.error instanceof ApiError ? entry.error.statusCode : undefined;
    return (
      <Card>
        <Text className="font-promptLight text-sm text-white/70">
          {status === 404
            ? `No definition found for “${word}”.`
            : status === 503
              ? 'The dictionary isn’t available right now. Try again in a moment.'
              : status === 429
                ? 'Too many look-ups at once. Try again in a minute.'
                : errorMessage(entry.error)}
        </Text>
      </Card>
    );
  }

  const data = entry.data;
  const meanings = data.meanings.slice(0, MAX_MEANINGS);
  const [pm, pd] = picked.split(':').map(Number);
  const chosen = meanings[pm]?.definitions[pd]?.definition ?? '';

  return (
    <Card>
      <View className="flex flex-row items-center gap-3">
        <View className="flex-1 flex-row flex-wrap items-baseline gap-x-2">
          <Text className="font-promptMedium text-xl text-white">{data.word}</Text>
          {!!data.phonetic && (
            <Text className="font-promptLight text-sm text-white/50">{data.phonetic}</Text>
          )}
        </View>
        {!!data.audio_url && (
          <Pressable
            onPress={() => {
              player.seekTo(0).catch(() => {});
              player.play();
            }}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={`Hear how “${data.word}” is pronounced`}
            className="rounded-full bg-white/10 p-2">
            <SpeakerHighIcon color="#E3E3E3" size={18} />
          </Pressable>
        )}
      </View>

      {meanings.map((meaning, mi) => (
        <View key={`${meaning.part_of_speech}-${mi}`} className="flex flex-col gap-2">
          <Text className="font-prompt-light-italic text-sm text-white/50">
            {meaning.part_of_speech}
          </Text>
          {meaning.definitions.slice(0, MAX_DEFINITIONS).map((d, di) => {
            const key = `${mi}:${di}`;
            const isPicked = key === picked;
            return (
              <Pressable
                key={key}
                onPress={() => setPicked(key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: isPicked }}
                accessibilityHint="Choose this meaning for your word bank"
                className={`flex flex-row gap-2 rounded-xl px-2.5 py-2 ${
                  isPicked ? 'bg-white/10' : ''
                }`}>
                <Text className="font-promptRegular text-sm text-white/40">{di + 1}.</Text>
                <View className="flex-1 gap-1">
                  <Text className="font-promptLight text-sm leading-6 text-white/90">
                    {d.definition}
                  </Text>
                  {!!d.example && (
                    <Text className="font-prompt-light-italic text-xs leading-5 text-white/50">
                      “{d.example}”
                    </Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}

      <Pressable
        onPress={() => chosen && onSave(chosen)}
        disabled={saving || !chosen}
        className="mt-1 flex flex-row items-center gap-2 self-start rounded-full bg-white/10 px-4 py-2.5">
        {saving ? (
          <ActivityIndicator color="#E3E3E3" size="small" />
        ) : (
          <BookBookmarkIcon color="#E3E3E3" size={16} />
        )}
        <Text className="font-promptRegular text-sm text-[#E3E3E3]">Save to word bank</Text>
      </Pressable>

      <Text className="font-promptLight text-[10px] text-white/30">{data.attribution}</Text>
    </Card>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <View className="flex flex-col gap-3 rounded-2xl bg-white/[0.06] p-4">{children}</View>;
}
