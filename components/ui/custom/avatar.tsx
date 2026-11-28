import { View, Text, Image } from 'react-native';
import { useUserstore } from '@/store/user';

export const initials = (name: string) => {
  const parts = name
    .trim()
    .split(/[\s._]+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

interface UserAvatarProps {
  size: number;
  /** Draws a ring around the avatar, e.g. for the focused tab. */
  ringColor?: string;
}

/** The signed-in user's photo, or their initials when they have none. */
export default function UserAvatar({ size, ringColor }: UserAvatarProps) {
  const username = useUserstore((s) => s.username);
  const pfp = useUserstore((s) => s.pfp);
  const ring = ringColor ? { borderWidth: 1.5, borderColor: ringColor } : null;
  const box = { width: size, height: size, borderRadius: size / 2 };

  return pfp ? (
    <Image source={{ uri: pfp }} style={[box, ring]} />
  ) : (
    <View style={[box, ring]} className="items-center justify-center bg-[#2D3FFF]">
      <Text className="font-promptRegular text-white" style={{ fontSize: size * 0.38 }}>
        {initials(username)}
      </Text>
    </View>
  );
}
