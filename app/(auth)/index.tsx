import { StatusBar } from 'expo-status-bar';
import { View, Text, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import AuthCard from '@/components/ui/custom/auth_card';
import CustomButton from '@/components/ui/custom/button';
import { CustomInput } from '@/components/ui/custom/input';

export default function AuthLogin() {
  const router = useRouter();

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 20,
      }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        start={{ x: 7, y: 1 }}
        end={{ x: 0, y: 0.09 }}
        className="absolute left-0 right-0 top-0 h-full"
      />

      {/*<View className="py-8">
        <Image source={require('@/assets/voxlex/icon.png')} className="mx-auto h-16 w-16" />
        <Text className="text-center font-instrument text-4xl text-white">VoxLex</Text>
      </View>*/}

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
              console.log('routing');
              router.push('/(tabs)/home');
            }}
          />
        </View>
      </AuthCard>
    </ScrollView>
  );
}
