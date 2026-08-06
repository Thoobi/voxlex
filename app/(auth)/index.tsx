import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import AuthCard from '@/components/ui/custom/auth_card';
import CustomButton from '@/components/ui/custom/button';
import { CustomInput } from '@/components/ui/custom/input';

export default function AuthLogin() {
  return (
    <View
      className="flex-1 justify-center"
      style={{
        paddingHorizontal: 20,
      }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        start={{ x: 7, y: 1 }}
        end={{ x: 0, y: 0.09 }}
        className="absolute left-0 right-0 top-0 h-full"
      />

      <AuthCard page="login">
        <View className="flex w-full flex-col items-center justify-center gap-5">
          <Text className="font-instrument text-2xl text-white/70">Login to your account</Text>
          <View className="flex w-full flex-col gap-4">
            <CustomInput label="Email" secureTextEntry={false} placeholder="Email" />
            <CustomInput label="Password" secureTextEntry={true} placeholder="Password" />
          </View>
          <CustomButton
            value={'Login'}
            onPress={() => {
              console.log('local');
            }}
          />
        </View>
      </AuthCard>
    </View>
  );
}
