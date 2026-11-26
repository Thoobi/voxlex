import { useState } from 'react';
import { toast } from 'sonner-native';
import { View, Text, Image, Pressable, TextInput, ActivityIndicator } from 'react-native';
import Animated, { FadeIn, LinearTransition, FadeOut } from 'react-native-reanimated';
import { BookmarkSimpleIcon, PlusIcon, XIcon, BookOpenIcon } from 'phosphor-react-native';
import { useTbr, useAddToTbr, useRemoveFromTbr } from '@/hooks/profile/tbr';
import type { TbrItem } from '@/service/profile';
import { capitalizeFirst } from '@/lib/book_text';
import { errorMessage } from '@/lib/errors';
import { fontvariants } from '@/components/style/fonts';

const COLLAPSED_COUNT = 4;

/** To-be-read list: books from the library or anywhere else, with a quick add form. */
export default function TbrSection({ onOpenBook }: { onOpenBook?: (bookId: string) => void }) {
  const tbr = useTbr();
  const addToTbr = useAddToTbr();
  const removeFromTbr = useRemoveFromTbr();
  const [adding, setAdding] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [error, setError] = useState<string>();

  const items = tbr.data ?? [];
  const visible = expanded ? items : items.slice(0, COLLAPSED_COUNT);

  const save = () => {
    if (!title.trim()) return setError('Add a title');
    setError(undefined);
    addToTbr.mutate(
      { title: title.trim().slice(0, 255), author: author.trim() || null },
      {
        onSuccess: () => {
          setTitle('');
          setAuthor('');
          setAdding(false);
        },
        onError: (err) => setError(errorMessage(err, { 409: 'That’s already on your list' })),
      }
    );
  };

  const remove = (item: TbrItem) =>
    removeFromTbr.mutate(item.id, {
      onError: (err) => toast.error('Couldn’t remove it', { description: errorMessage(err) }),
    });

  return (
    <View className="flex flex-col gap-3">
      <View className="flex flex-row items-center justify-between">
        <View className="flex flex-row items-center gap-2">
          <BookmarkSimpleIcon size={18} color="#FFCC00" weight="fill" />
          <Text className="font-promptMedium text-base text-white">To be read</Text>
          {items.length > 0 && (
            <Text className="font-promptLight text-sm text-white/40">{items.length}</Text>
          )}
        </View>
        {!adding && (
          <Pressable
            onPress={() => setAdding(true)}
            hitSlop={10}
            className="flex flex-row items-center gap-1">
            <PlusIcon size={14} color="#FFFFFF" weight="bold" />
            <Text className="font-promptRegular text-xs text-white">Add</Text>
          </Pressable>
        )}
      </View>

      {adding && (
        <Animated.View
          entering={FadeIn.duration(150)}
          className="flex flex-col gap-3 rounded-xl border border-base-border bg-white/[0.03] p-4">
          <TextInput
            value={title}
            onChangeText={setTitle}
            autoFocus
            maxLength={255}
            placeholder="Book title"
            placeholderTextColor="#FFFFFF50"
            style={{ fontFamily: fontvariants.promptRegular }}
            className="border-b border-b-white/20 py-2 text-sm text-white"
          />
          <TextInput
            value={author}
            onChangeText={setAuthor}
            maxLength={255}
            placeholder="Author (optional)"
            placeholderTextColor="#FFFFFF50"
            onSubmitEditing={save}
            style={{ fontFamily: fontvariants.promptRegular }}
            className="border-b border-b-white/20 py-2 text-sm text-white"
          />
          {!!error && <Text className="font-promptLight text-xs text-red-400">{error}</Text>}
          <View className="flex flex-row justify-end gap-2">
            <Pressable
              onPress={() => {
                setAdding(false);
                setError(undefined);
              }}
              className="rounded-full bg-white/10 px-4 py-2">
              <Text className="font-promptRegular text-xs text-white">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={save}
              disabled={addToTbr.isPending}
              className="rounded-full bg-white px-4 py-2">
              <Text className="font-promptMedium text-xs text-black">
                {addToTbr.isPending ? 'Adding…' : 'Add to list'}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      )}

      {tbr.isPending ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : tbr.isError ? (
        <Text className="font-promptLight text-sm text-red-400">{errorMessage(tbr.error)}</Text>
      ) : items.length === 0 && !adding ? (
        <Text className="font-promptLight text-sm text-white/50">
          Nothing here yet. Add books you want to read next, even ones you don’t have yet.
        </Text>
      ) : (
        <View className="flex flex-col gap-1">
          {visible.map((item) => (
            <Animated.View
              key={item.id}
              layout={LinearTransition.duration(200)}
              exiting={FadeOut.duration(150)}>
              <Pressable
                onPress={item.book_id && onOpenBook ? () => onOpenBook(item.book_id!) : undefined}
                className="flex flex-row items-center gap-3 rounded-xl px-1 py-2">
                {item.cover_url ? (
                  <Image source={{ uri: item.cover_url }} className="h-14 w-10 rounded" />
                ) : (
                  <View className="h-14 w-10 items-center justify-center rounded bg-white/10">
                    <BookOpenIcon size={16} color="#FFFFFF66" />
                  </View>
                )}
                <View className="flex flex-1 flex-col">
                  <Text className="font-promptRegular text-sm text-white" numberOfLines={1}>
                    {capitalizeFirst(item.title)}
                  </Text>
                  {!!item.author && (
                    <Text className="font-promptLight text-xs text-white/50" numberOfLines={1}>
                      {item.author}
                    </Text>
                  )}
                  {item.book_id && (
                    <Text className="font-promptLight text-[11px] text-[#FFCC00]/80">
                      In your library
                    </Text>
                  )}
                </View>
                <Pressable
                  onPress={() => remove(item)}
                  hitSlop={12}
                  accessibilityLabel={`Remove ${item.title} from your list`}>
                  <XIcon size={16} color="#FFFFFF80" />
                </Pressable>
              </Pressable>
            </Animated.View>
          ))}
          {items.length > COLLAPSED_COUNT && (
            <Pressable onPress={() => setExpanded((e) => !e)} className="py-2">
              <Text className="font-promptRegular text-xs text-white/60">
                {expanded ? 'Show less' : `Show all ${items.length}`}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}
