import { useState } from 'react';
import { toast } from 'sonner-native';
import {
  View,
  Text,
  Image,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
  StyleSheet,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { CameraIcon, PencilSimpleIcon, CheckIcon, XIcon } from 'phosphor-react-native';
import { useShallow } from 'zustand/react/shallow';
import { useUserstore } from '@/store/user';
import { useUpdateProfile } from '@/hooks/user/update_profile';
import { USERNAME_RE } from '@/service/auth';
import { errorMessage } from '@/lib/errors';
import { fontvariants } from '@/components/style/fonts';

const AVATAR_SIZE = 72;
const BIO_MAX = 300;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024; // backend limit
const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const initials = (name: string) => {
  const parts = name
    .trim()
    .split(/[\s._]+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

/** Avatar (tap to change/remove) + username (tap the pencil to edit) + email. */
export default function ProfileCard() {
  const { username, email, pfp, bio } = useUserstore(
    useShallow((s) => ({ username: s.username, email: s.email, pfp: s.pfp, bio: s.bio }))
  );
  const updateProfile = useUpdateProfile();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(username);
  const [error, setError] = useState<string>();
  const [bioDraft, setBioDraft] = useState(bio ?? '');
  // Show the saved bio once it arrives (e.g. /me finishing after the screen opened)
  const [syncedBio, setSyncedBio] = useState(bio);
  if (bio !== syncedBio) {
    setSyncedBio(bio);
    setBioDraft(bio ?? '');
  }
  const bioChanged = bioDraft.trim() !== (bio ?? '').trim();

  const save = (input: Parameters<typeof updateProfile.mutate>[0], onDone?: () => void) => {
    setError(undefined);
    updateProfile.mutate(input, {
      onSuccess: onDone,
      onError: (err) =>
        setError(
          errorMessage(err, {
            409: 'That username is already taken',
            502: "Couldn't upload the picture. Try again.",
          })
        ),
    });
  };

  const pickPhoto = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: AVATAR_TYPES,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.size && asset.size > MAX_AVATAR_BYTES) {
      setError('Pick an image under 5 MB');
      return;
    }
    save({ avatar: { uri: asset.uri, name: asset.name } });
  };

  const onAvatarPress = () => {
    if (!pfp) return void pickPhoto();
    Alert.alert('Profile photo', undefined, [
      { text: 'Choose a new photo', onPress: () => void pickPhoto() },
      { text: 'Remove photo', style: 'destructive', onPress: () => save({ removeAvatar: true }) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const saveUsername = () => {
    const next = draft.trim();
    if (next === username) return setEditing(false);
    if (!USERNAME_RE.test(next)) {
      setError('3–50 characters: letters, numbers, _ or .');
      return;
    }
    save({ username: next }, () => setEditing(false));
  };

  const busy = updateProfile.isPending;

  return (
    <View className="flex flex-col gap-3 overflow-hidden rounded-xl border border-base-border p-4">
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        start={{ x: 0.2, y: 3 }}
        end={{ x: 0.2, y: 0 }}
        // absoluteFill, not h-full: a % height in an auto-height card can come up short
        style={StyleSheet.absoluteFill}
      />
      <View className="flex flex-row items-center gap-4">
        <Pressable
          onPress={onAvatarPress}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={pfp ? 'Change or remove profile photo' : 'Add a profile photo'}
          style={{ width: AVATAR_SIZE, height: AVATAR_SIZE }}>
          {pfp ? (
            <Image
              source={{ uri: pfp }}
              style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 }}
            />
          ) : (
            <View
              style={{ width: AVATAR_SIZE, height: AVATAR_SIZE, borderRadius: AVATAR_SIZE / 2 }}
              className="items-center justify-center bg-[#2D3FFF]">
              <Text className="font-promptMedium text-xl text-white">{initials(username)}</Text>
            </View>
          )}
          {/* Camera badge */}
          <View className="absolute bottom-0 right-0 h-7 w-7 items-center justify-center rounded-full border-2 border-black bg-white">
            {busy ? (
              <ActivityIndicator size="small" color="#000" />
            ) : (
              <CameraIcon size={14} color="#000" weight="bold" />
            )}
          </View>
        </Pressable>

        <View className="flex flex-1 flex-col gap-1">
          {editing ? (
            <View className="flex flex-row items-center gap-2">
              <TextInput
                value={draft}
                onChangeText={setDraft}
                autoFocus
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={50}
                onSubmitEditing={saveUsername}
                returnKeyType="done"
                placeholder="Username"
                placeholderTextColor="#FFFFFF60"
                style={{ fontFamily: fontvariants.promptRegular }}
                className="flex-1 border-b border-b-white/30 py-1 text-lg text-white"
              />
              <Pressable onPress={saveUsername} disabled={busy} hitSlop={10}>
                <CheckIcon size={20} color="#FFFFFF" weight="bold" />
              </Pressable>
              <Pressable
                onPress={() => {
                  setEditing(false);
                  setDraft(username);
                  setError(undefined);
                }}
                hitSlop={10}>
                <XIcon size={20} color="#FFFFFF99" />
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => {
                setDraft(username);
                setEditing(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Edit username"
              className="flex flex-row items-center gap-2">
              <Text className="font-promptMedium text-lg text-white" numberOfLines={1}>
                {username}
              </Text>
              <PencilSimpleIcon size={16} color="#FFFFFF99" />
            </Pressable>
          )}
          <Text className="font-promptLight text-sm text-white/50" numberOfLines={1}>
            {email}
          </Text>
        </View>
      </View>
      {/* Bio: always an open field. Save / Cancel appear once it differs from what's saved. */}
      <View className="flex flex-col gap-2">
        <Text className="font-promptLight text-xs text-white/50">Bio</Text>
        <TextInput
          value={bioDraft}
          onChangeText={setBioDraft}
          multiline
          maxLength={BIO_MAX}
          placeholder="A few words about you and what you like to read"
          placeholderTextColor="#FFFFFF50"
          accessibilityLabel="Bio"
          style={{
            fontFamily: fontvariants.promptLight,
            minHeight: 72,
            textAlignVertical: 'top',
          }}
          className="rounded-lg border border-base-border bg-black/30 p-3 text-sm text-white"
        />
        <View className="flex flex-row items-center justify-between">
          <Text className="font-promptLight text-xs text-white/40">
            {[...bioDraft].length}/{BIO_MAX}
          </Text>
          {bioChanged && (
            <View className="flex flex-row gap-2">
              <Pressable
                onPress={() => setBioDraft(bio ?? '')}
                className="rounded-full bg-white/10 px-4 py-1.5">
                <Text className="font-promptRegular text-xs text-white">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  save({ bio: bioDraft.trim() || null }, () => toast.success('Bio saved'))
                }
                disabled={busy}
                className="rounded-full bg-white px-4 py-1.5">
                <Text className="font-promptMedium text-xs text-black">
                  {busy ? 'Saving…' : 'Save'}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>

      {!!error && <Text className="font-promptLight text-xs text-red-400">{error}</Text>}
    </View>
  );
}
