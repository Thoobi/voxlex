import { useMemo, useState } from 'react';
import { View, Text, Pressable, ActivityIndicator, FlatList, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import { ArrowLeftIcon, MagnifyingGlassIcon, TrashIcon } from 'phosphor-react-native';
import { useDeleteWord, useWords } from '@/hooks/reading/reading';
import { capitalizeFirst } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { fontvariants } from '@/components/style/fonts';
import type { BankWord } from '@/service/reading';

/** Words the reader saved while reading: what they mean and where they were found. */
export default function WordBank() {
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const words = useWords();
  const deleteWord = useDeleteWord();
  const [query, setQuery] = useState('');

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = words.data ?? [];
    return q
      ? list.filter(
          (w) => w.word.toLowerCase().includes(q) || w.definition.toLowerCase().includes(q)
        )
      : list;
  }, [words.data, query]);

  const remove = (word: BankWord) =>
    deleteWord.mutate(word, {
      onError: (err) => toast.error('Couldn’t remove the word', { description: errorMessage(err) }),
    });

  return (
    <View className="flex-1 bg-black">
      <StatusBar style="light" />
      <View className="flex flex-row items-center gap-3 px-4 py-3">
        <Pressable
          onPress={() => router.back()}
          hitSlop={16}
          accessibilityRole="button"
          accessibilityLabel="Back"
          android_ripple={{ color: 'rgba(255,255,255,0.2)', borderless: true, radius: 22 }}>
          <ArrowLeftIcon color="#FFFFFF" size={22} />
        </Pressable>
        <Text className="flex-1 font-instrument text-2xl text-white">Word bank</Text>
        {!!words.data?.length && (
          <Text className="font-promptLight text-xs text-white/40">
            {words.data.length} {words.data.length === 1 ? 'word' : 'words'}
          </Text>
        )}
      </View>

      {!!words.data?.length && (
        <View className="mx-5 mb-2 flex flex-row items-center gap-2 rounded-xl bg-white/[0.06] px-3">
          <MagnifyingGlassIcon color="rgba(255,255,255,0.4)" size={16} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search your words"
            placeholderTextColor="#ffffff60"
            className="flex-1 py-2.5 text-sm text-white"
            style={{ fontFamily: fontvariants.promptLight }}
            autoCorrect={false}
            autoCapitalize="none"
          />
        </View>
      )}

      {words.isPending ? (
        <ActivityIndicator color="#FFFFFF" className="py-20" />
      ) : words.isError ? (
        <View className="flex flex-col items-start gap-2 px-5 py-10">
          <Text className="font-promptLight text-sm text-red-400">{errorMessage(words.error)}</Text>
          <Pressable onPress={() => words.refetch()} hitSlop={12}>
            <Text className="font-promptLight text-sm text-white underline">Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={shown}
          keyExtractor={(w) => w.id}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 24 + bottom,
            gap: 12,
          }}
          ListEmptyComponent={
            <Text className="px-4 py-16 text-center font-promptLight text-sm leading-6 text-white/50">
              {query
                ? 'No saved words match that.'
                : 'No words yet. In the reader, long-press a paragraph, tap a word and choose Define, then Save to word bank.'}
            </Text>
          }
          renderItem={({ item }) => (
            <View
              className={`flex flex-col gap-2 rounded-2xl bg-white/[0.06] p-4 ${
                deleteWord.isPending && deleteWord.variables?.id === item.id ? 'opacity-40' : ''
              }`}>
              <View className="flex flex-row items-start justify-between gap-3">
                <Text className="flex-1 font-promptMedium text-lg text-white">{item.word}</Text>
                <Pressable
                  onPress={() => remove(item)}
                  hitSlop={12}
                  accessibilityLabel={`Remove ${item.word}`}>
                  <TrashIcon color="rgba(255,255,255,0.45)" size={16} />
                </Pressable>
              </View>
              <Text className="font-promptLight text-sm leading-6 text-white/85">
                {item.definition}
              </Text>
              {!!item.context_snippet && (
                <Text className="border-l-2 border-l-white/15 pl-3 font-prompt-light-italic text-xs leading-5 text-white/55">
                  {item.context_snippet}
                </Text>
              )}
              {!!item.book_title && (
                <Text className="font-promptLight text-xs text-white/40" numberOfLines={1}>
                  {capitalizeFirst(item.book_title)}
                  {item.chapter_index ? ` · Chapter ${item.chapter_index}` : ''}
                </Text>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}
