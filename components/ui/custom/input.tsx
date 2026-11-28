import { fontvariants } from '@/components/style/fonts';
import { useState } from 'react';
import { TextInput, Text, View, Pressable, type TextInputProps } from 'react-native';
import { EyeIcon, EyeSlashIcon } from 'phosphor-react-native';

interface CustomInputProps extends TextInputProps {
  placeholder?: string;
  value?: string;
  label: string;
  onChangeText?: (text: string) => void;
  className?: string;
  containerClassName?: string;
  secureTextEntry?: boolean;
  error?: string | undefined;
}

export const CustomInput: React.FC<CustomInputProps> = ({
  placeholder,
  label,
  value,
  onChangeText,
  secureTextEntry,
  className = '',
  containerClassName = '',
  error,
  style,
  ...rest
}) => {
  // Password fields get an eye button to show / hide what's typed
  const [revealed, setRevealed] = useState(false);

  return (
    <View className="flex flex-col gap-2">
      <View
        className={`flex w-full flex-row items-center gap-2 rounded-lg border-b border-b-[#1E1E1E] bg-transparent ${containerClassName}`}>
        <TextInput
          {...rest}
          ref={(ref) => {
            if (ref) ref.setNativeProps({ style: { fontFamily: fontvariants.promptExtraLight } });
          }}
          placeholder={placeholder}
          placeholderTextColor={'#ffffff60'}
          value={value}
          className={`flex-1 pb-3 pt-8 font-promptRegular text-base font-normal text-white ${className}`}
          style={[{ fontFamily: fontvariants.instrumentRegular }, style]}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !revealed}
          // iOS's Strong Password AutoFill heuristic (usually triggered by the
          // second password-like field, i.e. "confirm password") can render
          // the typed text unmasked despite secureTextEntry — opting out via
          // textContentType is the standard RN workaround. Must come after the
          // {...rest} spread so it isn't clobbered by an undefined from rest.
          textContentType={secureTextEntry ? 'oneTimeCode' : rest.textContentType}
        />
        {secureTextEntry && (
          <Pressable
            onPress={() => setRevealed((v) => !v)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            className="pb-3 pt-8">
            {revealed ? (
              <EyeSlashIcon color="#ffffff99" size={20} />
            ) : (
              <EyeIcon color="#ffffff99" size={20} />
            )}
          </Pressable>
        )}
      </View>
      {error && <Text className="font-instrument text-xs text-red-500">{error}</Text>}
    </View>
  );
};
