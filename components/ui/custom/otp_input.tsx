import { fontvariants } from '@/components/style/fonts';
import { TextInput, Text, View, TextInputProps } from 'react-native';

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
  return (
    <View className="flex flex-col gap-2">
      <View
        className={`flex w-full flex-row items-center gap-2 rounded-lg border-b border-b-[#1E1E1E] bg-transparent ${containerClassName}`}>
        {Array.(8).map((_, index) => (
          <TextInput
            key={index}
            value={value?.[index] ?? ''}
            onChangeText={(text) => onChangeText?.(text)}
            secureTextEntry={secureTextEntry}
            className={`font-promptRegular h-9 w-10 flex-1 pb-3 pt-8 text-base font-normal text-white ${className}`}
            style={[{ fontFamily: fontvariants.instrumentRegular }, style]}
          />
        ))}
      </View>
      {error && <Text className="font-instrument text-xs text-red-500">{error}</Text>}
    </View>
  );
};
