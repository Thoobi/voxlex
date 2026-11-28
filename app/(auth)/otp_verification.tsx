import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { useAuthstore } from '@/store/auth';
import { useIsAuthenticated } from '@/store/session';
import { useVerifyEmail } from '@/hooks/auth/verify_email';
import { useResendOtp } from '@/hooks/auth/resend_otp';
import { errorMessage, OTP_ERRORS } from '@/lib/errors';
import { LinearGradient } from 'expo-linear-gradient';
import AuthCard from '@/components/ui/custom/auth_card';
import CustomButton from '@/components/ui/custom/button';
import { CustomOtpInput } from '@/components/ui/custom/otp_input';

const RESEND_COOLDOWN = 60; // backend allows one resend per 60s

export default function OtpVerification() {
  const router = useRouter();
  const emailOtp = useAuthstore((s) => s.emailOtp);
  const setEmailOtp = useAuthstore((s) => s.setEmailOtp);
  const pendingEmail = useAuthstore((s) => s.pendingEmail);
  const isAuthenticated = useIsAuthenticated();
  const verify = useVerifyEmail();
  const resend = useResendOtp();

  const [error, setError] = useState<string>();
  const [info, setInfo] = useState<string>();
  // A code was just sent by register / login, so start on cooldown.
  const [resendIn, setResendIn] = useState(RESEND_COOLDOWN);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  // Nothing to verify (e.g. app reloaded on this screen) → back to login. Skipped once signed in:
  // a successful verify clears pendingEmail and the root layout takes us to the tabs instead.
  useEffect(() => {
    if (!pendingEmail && !isAuthenticated) router.replace('/(auth)');
  }, [pendingEmail, isAuthenticated, router]);

  const handleVerify = () => {
    const code = emailOtp.replace(/\s/g, '');
    if (!/^\d{5}$/.test(code)) {
      setError('Enter the 5-digit code');
      return;
    }
    setError(undefined);
    verify.mutate(code, {
      // Logged in → root layout redirects to the tabs. Otherwise ask them to sign in.
      onSuccess: ({ loggedIn }) => {
        if (!loggedIn) router.replace('/(auth)');
      },
      onError: (err) => setError(errorMessage(err, OTP_ERRORS)),
    });
  };

  const handleResend = () => {
    setError(undefined);
    resend.mutate(undefined, {
      onSuccess: () => {
        setInfo(`A new code was sent to ${pendingEmail}`);
        setResendIn(RESEND_COOLDOWN);
      },
      onError: (err) =>
        setError(errorMessage(err, { 429: 'Please wait a minute before resending' })),
    });
  };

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
      <AuthCard page="verification" resendIn={resendIn} onResend={handleResend}>
        <View className="flex w-full flex-col items-center justify-center gap-5">
          <Text className="font-instrument text-2xl text-white/70">Email Verification</Text>
          {!!pendingEmail && (
            <Text className="w-full text-center font-promptLight text-sm text-white/50">
              {info ?? `Enter the code sent to ${pendingEmail}`}
            </Text>
          )}
          <CustomOtpInput
            label="OTP"
            placeholder="OTP"
            value={emailOtp}
            onChangeText={setEmailOtp}
            error={error}
          />
          <CustomButton
            value={verify.isPending ? <ActivityIndicator color="#fff" /> : 'Submit'}
            disabled={verify.isPending}
            onPress={handleVerify}
          />
        </View>
      </AuthCard>
    </View>
  );
}
