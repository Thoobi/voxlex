import { useEffect, useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import AuthCard from '@/components/ui/custom/auth_card';
import CustomButton from '@/components/ui/custom/button';
import { CustomInput } from '@/components/ui/custom/input';
import { CustomOtpInput } from '@/components/ui/custom/otp_input';
import { useAuthstore } from '@/store/auth';
import { MIN_PASSWORD_LENGTH } from '@/service/auth';
import { useForgotPassword } from '@/hooks/auth/forgot_password';
import { useResetPassword } from '@/hooks/auth/reset_password';
import { errorMessage, OTP_ERRORS } from '@/lib/errors';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESEND_COOLDOWN = 60; // backend sends at most one code per 60s

type Field = 'email' | 'code' | 'password' | 'confirm' | 'form';

export default function ForgotPassword() {
  const router = useRouter();
  const pendingEmail = useAuthstore((s) => s.pendingEmail);
  const forgot = useForgotPassword();
  const reset = useResetPassword();

  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [info, setInfo] = useState<string>();
  const loading = forgot.isPending || reset.isPending;
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const sendCode = (address: string) => {
    setErrors({});
    forgot.mutate(address, {
      onSuccess: () => {
        // The backend returns 200 whether or not the account exists, so the wording stays neutral.
        setInfo(`If an account exists for ${address}, a reset code is on its way.`);
        setResendIn(RESEND_COOLDOWN);
        setStep('reset');
      },
      onError: (err) => setErrors({ form: errorMessage(err) }),
    });
  };

  const handleSendCode = () => {
    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmed)) {
      setErrors({ email: 'Enter a valid email' });
      return;
    }
    sendCode(trimmed);
  };

  const handleReset = () => {
    const cleanCode = code.replace(/\s/g, '');
    const nextErrors: typeof errors = {};
    if (!/^\d{5}$/.test(cleanCode)) nextErrors.code = 'Enter the 5-digit code';
    if (password.length < MIN_PASSWORD_LENGTH)
      nextErrors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters`;
    if (confirm !== password) nextErrors.confirm = "Passwords don't match";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    reset.mutate(
      { code: cleanCode, newPassword: password },
      {
        onSuccess: () => router.replace({ pathname: '/(auth)', params: { reset: '1' } }),
        onError: (err) => setErrors({ form: errorMessage(err, OTP_ERRORS) }),
      }
    );
  };

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 20 }}>
      <StatusBar style="light" />
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        locations={[0, 0.5283744931221008, 1]}
        start={{ x: 0.5066225095666608, y: 2.1216214924629426 }}
        end={{ x: 0.4817880720728507, y: 0.7027026112560453 }}
        className="absolute left-0 right-0 top-0 h-full"
      />
      <AuthCard page="forgot">
        <View className="flex w-full flex-col items-center justify-center gap-5">
          <Text className="font-instrument text-2xl text-white/70">
            {step === 'email' ? 'Forgot Password' : 'Reset Password'}
          </Text>

          {step === 'email' ? (
            <CustomInput
              label="Email"
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              error={errors.email}
            />
          ) : (
            <View className="flex w-full flex-col gap-4">
              {info && (
                <Text className="w-full text-center font-promptLight text-sm text-white/50">
                  {info}
                </Text>
              )}
              <CustomOtpInput
                label="Code"
                value={code}
                onChangeText={setCode}
                error={errors.code}
              />
              <CustomInput
                label="New Password"
                placeholder="New Password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
                error={errors.password}
              />
              <CustomInput
                label="Confirm Password"
                placeholder="Confirm Password"
                secureTextEntry
                value={confirm}
                onChangeText={setConfirm}
                error={errors.confirm}
              />
              <View className="flex flex-row items-center justify-between">
                <Pressable onPress={() => setStep('email')} hitSlop={12}>
                  <Text className="font-promptLight text-sm text-white/60">Change email</Text>
                </Pressable>
                {resendIn > 0 ? (
                  <Text className="font-promptLight text-sm text-[#4F4F4F]">
                    Resend in {resendIn}s
                  </Text>
                ) : (
                  <Pressable onPress={() => sendCode(pendingEmail)} hitSlop={12}>
                    <Text className="font-promptLight text-sm text-white underline">
                      Resend code
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {errors.form && (
            <Text className="w-full font-promptLight text-sm text-red-500">{errors.form}</Text>
          )}

          <CustomButton
            value={
              loading ? (
                <ActivityIndicator color="#fff" />
              ) : step === 'email' ? (
                'Send reset code'
              ) : (
                'Reset Password'
              )
            }
            disabled={loading}
            onPress={step === 'email' ? handleSendCode : handleReset}
          />
        </View>
      </AuthCard>
    </ScrollView>
  );
}
