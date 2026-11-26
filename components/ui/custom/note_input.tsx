import { fontvariants } from '@/components/style/fonts';
import { TextInput, Text, View, TextInputProps } from 'react-native';

interface CustomInputProps extends TextInputProps {
  placeholder?: string;
  value?: string;
  label?: string;
  onChangeText?: (text: string) => void;
  className?: string;
  containerClassName?: string;
}

export const NoteInput: React.FC<CustomInputProps> = ({
  placeholder,
  label,
  value,
  onChangeText,
  className = '',
  containerClassName = '',
  style,
  ...rest
}) => {
  return (
    <View className="flex flex-col gap-2">
      <View
        className={`flex w-full flex-1 flex-row items-center gap-2 rounded-lg bg-transparent ${containerClassName}`}>
        <TextInput
          {...rest}
          ref={(ref) => {
            if (ref) ref.setNativeProps({ style: { fontFamily: fontvariants.promptExtraLight } });
          }}
          placeholder={placeholder}

          placeholderTextColor={'#ffffff60'}
          value={value}
          className={`flex-1 pb-3 pt-8 font-promptRegular text-base font-normal text-white caret-white ${className}`}
          style={[{ fontFamily: fontvariants.instrumentRegular }, style]}
          onChangeText={onChangeText}

          textContentType={rest.textContentType}
        />
      </View>
    </View>
  );
};
