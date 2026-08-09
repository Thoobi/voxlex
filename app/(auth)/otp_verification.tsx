import { View, Text } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useAuthstore } from '@/store/auth';
import { LinearGradient } from 'expo-linear-gradient';
import AuthCard from '@/components/ui/custom/auth_card';
import CustomButton from '@/components/ui/custom/button';
import { CustomOtpInput } from '@/components/ui/custom/otp_input';

export default function OtpVerification() {
  const { emailOtp, setEmailOtp } = useAuthstore();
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
      <AuthCard page="verification">
        <View className="flex w-full flex-col items-center justify-center gap-5">
          <Text className="font-instrument text-2xl text-white/70">Email Verification</Text>
          <CustomOtpInput
            label="OTP"
            placeholder="OTP"
            value={emailOtp}
            onChangeText={(val) => {
              setEmailOtp(val);
              console.log(val);
            }}
          />
          <CustomButton
            value={'Submit'}
            onPress={() => {
              console.log('local');
            }}
          />
        </View>
      </AuthCard>
    </View>
  );
}
