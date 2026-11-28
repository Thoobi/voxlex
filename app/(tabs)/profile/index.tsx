import { Text, ScrollView, Alert } from 'react-native';
import { BookBookmarkIcon, SignOutIcon, UserMinusIcon } from 'phosphor-react-native';
import { useRouter } from 'expo-router';
import ProfileCard from '@/components/ui/settings/profile_card';
import CharacterPicks from '@/components/ui/settings/character_picks';
import { SettingsSection, SettingsRow } from '@/components/ui/settings/settings_row';
import { useLogout } from '@/hooks/auth/logout';
import { usePlayerStore } from '@/store/player';
import { PLAYER_COLLAPSED_HEIGHT } from '@/constant';
import { TAB_BAR_HEIGHT } from '@/components/ui/custom/tab_bar';

/** Everything about the user: who they are, their picks, and their account. */
export default function Profile() {
  const router = useRouter();
  const logout = useLogout();
  // Leave room for the mini player + tab bar over the bottom of the screen
  const hasBook = usePlayerStore((s) => s.currentlyPlaying !== null);
  const bottomSpace = (hasBook ? PLAYER_COLLAPSED_HEIGHT : TAB_BAR_HEIGHT) + 24;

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
      <Text className="font-instrument text-3xl text-white">Profile</Text>

      <ProfileCard />

      <CharacterPicks />

      <SettingsSection title="Reading">
        <SettingsRow
          icon={BookBookmarkIcon}
          label="Word bank"
          description="Words you saved while reading"
          onPress={() => router.push('/word_bank')}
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
