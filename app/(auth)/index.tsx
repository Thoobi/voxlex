import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AuthCard from '@/components/ui/custom/auth_card';
import CustomButton from '@/components/ui/custom/button';
import { CustomInput } from '@/components/ui/custom/input';
import { useLogin } from '@/hooks/auth/login';
import { errorMessage, statusOf } from '@/lib/errors';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthLogin() {
  const router = useRouter();
  const { reset } = useLocalSearchParams<{ reset?: string }>();
  const login = useLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

  const handleLogin = () => {
    const trimmedEmail = email.trim().toLowerCase();
    const nextErrors: typeof errors = {};
    if (!EMAIL_RE.test(trimmedEmail)) nextErrors.email = 'Enter a valid email';
    if (!password) nextErrors.password = 'Enter your password';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    // On success the root layout redirects to the tabs once authenticated.
    login.mutate(
      { email: trimmedEmail, password },
      {
        onError: (error) => {
          if (statusOf(error) === 403) {
            // Email not verified: a fresh code was sent
            router.push('/(auth)/otp_verification');
            return;
          }
          setErrors({ form: errorMessage(error, { 401: 'Incorrect email or password' }) });
        },
      }
    );
  };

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
        start={{ x: 0.2, y: 5 }}
        end={{ x: 0.4, y: 0 }}
        className="absolute left-0 right-0 top-0 h-full"
      />

      <AuthCard page="login">
        <View className="flex w-full flex-col items-center justify-center gap-5">
          <Text className="font-instrument text-2xl text-white/70">Login to your account</Text>
          <View className="flex w-full flex-col gap-4">
            <CustomInput
              label="Email"
              secureTextEntry={false}
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              error={errors.email}
            />
            <CustomInput
              label="Password"
              secureTextEntry={true}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              error={errors.password}
            />
          </View>
          {reset === '1' && !errors.form && (
            <Text className="w-full font-promptLight text-sm text-green-500">
              Password changed. Log in with your new password.
            </Text>
          )}
          {errors.form && (
            <Text className="w-full font-promptLight text-sm text-red-500">{errors.form}</Text>
          )}
          <CustomButton
            value={login.isPending ? <ActivityIndicator color="#fff" /> : 'Login'}
            disabled={login.isPending}
            onPress={handleLogin}
          />
        </View>
      </AuthCard>
    </ScrollView>
  );
}
