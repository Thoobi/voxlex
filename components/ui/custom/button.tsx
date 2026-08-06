import React from 'react';
import { Pressable, Text, View, Image } from 'react-native';
import Icons from '@/assets/extra/extra';

interface CustomButtonProps {
  value: string | React.ReactNode;
  disabled?: boolean;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
  continuewith?: string;
}

export default function CustomButton({
  value,
  onPress,
  disabled = false,
  variant = 'primary',
  className,
  continuewith,
}: CustomButtonProps) {
  const baseClasses = `flex w-full flex-row items-center justify-between rounded-lg px-6 ${continuewith === 'google' ? 'py-4' : 'py-4'}`;
  const primary =
    variant === 'primary'
      ? disabled
        ? 'bg-primary-6/50'
        : 'bg-primary-6'
      : `bg-transparent  ${disabled ? 'opacity-50' : ''}`;
  const ghost = 'bg-transparent';
  const secondary = 'bg-grey-1  ';
  const allVariants = { primary, secondary, ghost };

  const containerClass = `${allVariants[variant]} ${baseClasses} ${className ?? ''}`;

  const textClass = `text-center font-promptRegular ${variant === 'primary' && 'text-white'} ${variant === 'secondary' && 'text-black'} ${variant === 'ghost' && 'text-grey-4'} ${className ?? ''}`;

  return (
    <Pressable onPress={onPress} disabled={disabled} className={`${containerClass}`}>
      <View className="flex flex-1 flex-row items-center justify-center gap-2">
        {continuewith === 'google' && (
          <View className="h-6 w-6">
            <Image source={Icons[0]} className="h-full w-full" />
          </View>
        )}
        {typeof value === 'string' ? (
          <Text className={textClass}>{value}</Text>
        ) : (
          <View>{value}</View>
        )}
      </View>
    </Pressable>
  );
}
