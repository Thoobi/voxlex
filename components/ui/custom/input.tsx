import { fontvariants } from '@/components/style/fonts';
import { TextInput, Text, View, TextInputProps } from 'react-native';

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
          className={`font-promptRegular flex-1 pb-3 pt-8 text-base font-normal text-white ${className}`}
          style={[{ fontFamily: fontvariants.instrumentRegular }, style]}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry}
          // iOS's Strong Password AutoFill heuristic (usually triggered by the
          // second password-like field, i.e. "confirm password") can render
          // the typed text unmasked despite secureTextEntry — opting out via
          // textContentType is the standard RN workaround. Must come after the
          // {...rest} spread so it isn't clobbered by an undefined from rest.
          textContentType={secureTextEntry ? 'oneTimeCode' : rest.textContentType}
        />
      </View>
      {error && <Text className="font-instrument text-xs text-red-500">{error}</Text>}
    </View>
  );
};
