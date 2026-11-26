import { fontvariants } from '@/components/style/fonts';
import { useRef } from 'react';
import { TextInput, Text, View, TextInputProps, Platform } from 'react-native';

interface CustomOtpInputProps extends TextInputProps {
  placeholder?: string;
  value?: string;
  label: string;
  onChangeText?: (text: string) => void;
  className?: string;
  containerClassName?: string;
  secureTextEntry?: boolean;
  error?: string | undefined;
}

export const CustomOtpInput: React.FC<CustomOtpInputProps> = ({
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
  const OTP_LENGTH = 5; // Backend sends 5-digit codes
  const inputRefs = useRef<(TextInput | null)[]>([]);

  const focusIndex = (i: number) => {
    if (i >= 0 && i < OTP_LENGTH) {
      inputRefs.current[i]?.focus();
    } else if (i >= OTP_LENGTH) {
      inputRefs.current[OTP_LENGTH - 1]?.blur();
    }
  };

  const handleChange = (text: string, index: number) => {
    const cleaned = text.replace(/[^0-9]/g, '');

    if (cleaned.length > 1) {
      const currentChars = (value ?? '').padEnd(OTP_LENGTH, ' ').split('');
      let lastOffset = 0;
      for (let offset = 0; offset < cleaned.length && index + offset < OTP_LENGTH; offset++) {
        currentChars[index + offset] = cleaned[offset];
        lastOffset = offset;
      }
      onChangeText?.(currentChars.join('').trimEnd());
      focusIndex(index + lastOffset + 1);
      return;
    }

    const newChar = cleaned.slice(-1);
    const currentChars = (value ?? '').padEnd(OTP_LENGTH, ' ').split('');
    currentChars[index] = newChar || ' ';
    onChangeText?.(currentChars.join('').trimEnd());

    if (newChar) {
      focusIndex(index + 1);
    }
  };

  const handleKeyPress = (
    e: Parameters<NonNullable<TextInputProps['onKeyPress']>>[0],
    index: number
  ) => {
    if (e.nativeEvent.key === 'Backspace' && !value?.[index]) {
      focusIndex(index - 1);
    }
  };

  const setInputRef = useRef(
    Array.from({ length: OTP_LENGTH }, (_, i) => (ref: TextInput | null) => {
      inputRefs.current[i] = ref;
    })
  ).current;

  return (
    <View className="flex flex-col gap-2">
      <View
        className={`flex w-full flex-row items-center gap-3 rounded-lg bg-transparent ${containerClassName}`}>
        {Array.from({ length: OTP_LENGTH }, (_, i) => (
          <TextInput
            ref={setInputRef[i]}
            key={i}
            value={value?.[i]}
            onChangeText={(text) => handleChange(text, i)}
            onKeyPress={(e) => handleKeyPress(e, i)}
            placeholder="0"
            placeholderTextColor={'#1E1E1E'}
            secureTextEntry={secureTextEntry}
            className={`flex-1 border-b border-b-[#1E1E1E] pb-3 pt-8 text-center font-promptRegular text-lg font-normal text-white ${className}`}
            style={[{ fontFamily: fontvariants.instrumentRegular }, style]}
            textContentType={i === 0 ? 'oneTimeCode' : undefined}
            maxLength={Platform.OS === 'ios' ? 2 : 1}
          />
        ))}
      </View>
      {error && <Text className="font-instrument text-xs text-red-500">{error}</Text>}
      {}
    </View>
  );
};
