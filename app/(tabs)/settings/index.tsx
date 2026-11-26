import { View, Text, ScrollView, Pressable, Alert } from 'react-native';
import { toast } from 'sonner-native';
import Constants from 'expo-constants';
import {
  TextAaIcon,
  SpeakerHighIcon,
  MoonIcon,
  BellIcon,
  TrashIcon,
  InfoIcon,
  SignOutIcon,
  UserMinusIcon,
} from 'phosphor-react-native';
import ProfileCard from '@/components/ui/settings/profile_card';
import CharacterPicks from '@/components/ui/settings/character_picks';
import { SettingsSection, SettingsRow } from '@/components/ui/settings/settings_row';
import { useLogout } from '@/hooks/auth/logout';
import { useDeleteLibrary } from '@/hooks/books/delete_library';
import { useSettingsStore, type ReaderTextSize } from '@/store/settings';
import { usePlayerStore } from '@/store/player';
import { PLAYER_COLLAPSED_HEIGHT } from '@/constant';
import { TAB_BAR_HEIGHT } from '@/components/ui/custom/tab_bar';
import { errorMessage } from '@/lib/errors';

const TEXT_SIZES: { id: ReaderTextSize; label: string }[] = [
  { id: 'small', label: 'S' },
  { id: 'medium', label: 'M' },
  { id: 'large', label: 'L' },
];

/** S / M / L pill toggle for the reader text size. */
function TextSizePicker() {
  const size = useSettingsStore((s) => s.readerTextSize);
  const setSize = useSettingsStore((s) => s.setReaderTextSize);
  return (
    <View className="flex flex-row rounded-full bg-white/10 p-0.5">
      {TEXT_SIZES.map((option) => {
        const active = option.id === size;
        return (
          <Pressable
            key={option.id}
            onPress={() => setSize(option.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`Text size ${option.id}`}
            className={`h-7 w-8 items-center justify-center rounded-full ${active ? 'bg-white' : ''}`}>
            <Text
              className={`font-promptMedium text-xs ${active ? 'text-black' : 'text-white/70'}`}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Settings() {
  const logout = useLogout();
  const deleteLibrary = useDeleteLibrary();
  // Leave room for the mini player + tab bar over the bottom of the screen
  const hasBook = usePlayerStore((s) => s.currentlyPlaying !== null);
  const bottomSpace = (hasBook ? PLAYER_COLLAPSED_HEIGHT : TAB_BAR_HEIGHT) + 24;

  const confirmDeleteLibrary = () =>
    Alert.alert(
      'Delete your library?',
      'This permanently deletes every book you uploaded, with its chapters and files. This can’t be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete library',
          style: 'destructive',
          onPress: () =>
            deleteLibrary.mutate(undefined, {
              onSuccess: () => toast.success('Library deleted'),
              onError: (err) =>
                toast.error('Couldn’t delete your library', { description: errorMessage(err) }),
            }),
        },
      ]
    );

  const confirmLogout = () =>
    Alert.alert('Log out?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => logout.mutate() },
    ]);

  return (
    <ScrollView
      className="flex-1 bg-black"
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: 24,
        paddingBottom: bottomSpace,
        gap: 24,
      }}>
      <Text className="font-instrument text-3xl text-white">Settings</Text>

      <ProfileCard />

      <CharacterPicks />

      <SettingsSection title="Reading">
        <SettingsRow
          icon={TextAaIcon}
          label="Text size"
          description="Size of the text in the reader"
          right={<TextSizePicker />}
          divider={false}
        />
        <SettingsRow
          icon={SpeakerHighIcon}
          label="Listening speed"
          description="Default playback speed"
          soon
        />
      </SettingsSection>

      <SettingsSection title="Appearance">
        <SettingsRow
          icon={MoonIcon}
          label="Theme"
          description="Light and system themes are coming"
          value="Dark"
          divider={false}
        />
      </SettingsSection>

      <SettingsSection title="Notifications">
        <SettingsRow
          icon={BellIcon}
          label="Book ready"
          description="Get notified when an upload finishes processing"
          soon
          divider={false}
        />
      </SettingsSection>

      <SettingsSection title="Library">
        <SettingsRow
          icon={TrashIcon}
          label={deleteLibrary.isPending ? 'Deleting…' : 'Delete my library'}
          description="Remove every book you uploaded"
          onPress={deleteLibrary.isPending ? undefined : confirmDeleteLibrary}
          destructive
          divider={false}
        />
      </SettingsSection>

      <SettingsSection title="About">
        <SettingsRow
          icon={InfoIcon}
          label="Version"
          value={Constants.expoConfig?.version ?? '—'}
          divider={false}
        />
      </SettingsSection>

      <SettingsSection title="Account">
        <SettingsRow
          icon={SignOutIcon}
          label="Log out"
          onPress={confirmLogout}
          destructive
          divider={false}
        />
        <SettingsRow icon={UserMinusIcon} label="Delete account" soon />
      </SettingsSection>
    </ScrollView>
  );
}
