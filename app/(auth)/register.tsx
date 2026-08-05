import { View, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import AuthCard from '@/components/ui/custom/auth_card';
import CustomButton from '@/components/ui/custom/button';
import { CustomInput } from '@/components/ui/custom/input';

export default function AuthRegister() {
  return (
    <View
      className="flex-1 justify-center"
      style={{
        paddingHorizontal: 20,
      }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        locations={[0, 0.5283744931221008, 1]}
        start={{ x: 0.5066225095666608, y: 2.1216214924629426 }}
        end={{ x: 0.4817880720728507, y: 0.7027026112560453 }}
        className="absolute left-0 right-0 top-0 h-full"
      />
      <AuthCard>
        <View className="flex w-full flex-col items-center justify-center gap-5">
          <Text className="font-instrument text-2xl text-white/50">Create your account</Text>
          <View className="flex w-full flex-col gap-4">
            <CustomInput label="Email" placeholder="Email" />
            <CustomInput label="Password" placeholder="Password" />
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
