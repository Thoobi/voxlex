import type { ReactNode } from 'react';
import { View, Text, Pressable } from 'react-native';
import { CaretRightIcon, type Icon } from 'phosphor-react-native';

/** A titled group of rows with the auth-card style border. */
export function SettingsSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="flex flex-col gap-2">
      <Text className="px-1 font-promptMedium text-xs uppercase tracking-wider text-white/40">
        {title}
      </Text>
      <View className="overflow-hidden rounded-xl border border-base-border bg-white/[0.03]">
        {children}
      </View>
    </View>
  );
}

interface SettingsRowProps {
  icon: Icon;
  label: string;
  /** Secondary text under the label */
  description?: string;
  /** Text on the right, e.g. the current value */
  value?: string;
  /** Custom control on the right (overrides value/chevron) */
  right?: ReactNode;
  onPress?: () => void;
  /** Feature not built yet: dimmed, not tappable, shows a "Soon" pill */
  soon?: boolean;
  destructive?: boolean;
  /** Draws the divider above this row */
  divider?: boolean;
}

export function SettingsRow({
  icon: RowIcon,
  label,
  description,
  value,
  right,
  onPress,
  soon,
  destructive,
  divider = true,
}: SettingsRowProps) {
  const color = destructive ? '#F87171' : '#FFFFFF';
  return (
    <Pressable
      onPress={onPress}
      disabled={soon || !onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={{ disabled: soon || !onPress }}
      android_ripple={onPress && !soon ? { color: 'rgba(255, 255, 255, 0.06)' } : undefined}
      className={`flex flex-row items-center gap-3 px-4 py-3.5 ${
        divider ? 'border-t border-t-base-border' : ''
      } ${soon ? 'opacity-45' : ''}`}>
      <RowIcon size={20} color={color} />
      <View className="flex flex-1 flex-col gap-0.5">
        <Text
          className={`font-promptRegular text-sm ${destructive ? 'text-red-400' : 'text-white'}`}>
          {label}
        </Text>
        {!!description && (
          <Text className="font-promptLight text-xs text-white/50">{description}</Text>
        )}
      </View>
      {soon ? (
        <View className="rounded-full bg-white/10 px-2 py-0.5">
          <Text className="font-promptRegular text-[10px] text-white/70">Soon</Text>
        </View>
      ) : (
        (right ?? (
          <View className="flex flex-row items-center gap-1">
            {!!value && <Text className="font-promptLight text-sm text-white/50">{value}</Text>}
            {onPress && !destructive && <CaretRightIcon size={14} color="#FFFFFF66" />}
          </View>
        ))
      )}
    </Pressable>
  );
}
