import { useState } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthstore } from '@/store/auth';
import { useRegister } from '@/hooks/auth/register';
import { errorMessage } from '@/lib/errors';
import { USERNAME_RE, MIN_PASSWORD_LENGTH } from '@/service/auth';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import AuthCard from '@/components/ui/custom/auth_card';
import CustomButton from '@/components/ui/custom/button';
import { CustomInput } from '@/components/ui/custom/input';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Field = 'email' | 'username' | 'password' | 'confirm' | 'form';

export default function AuthRegister() {
  const router = useRouter();
  const register = useRegister();
  const agreedToTerms = useAuthstore((s) => s.agreedToTerms);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});

  const handleRegister = () => {
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedUsername = username.trim();
    const nextErrors: typeof errors = {};
    if (!EMAIL_RE.test(trimmedEmail)) nextErrors.email = 'Enter a valid email';
    if (!USERNAME_RE.test(trimmedUsername))
      nextErrors.username = '3–50 characters: letters, numbers, _ or .';
    if (password.length < MIN_PASSWORD_LENGTH)
      nextErrors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters`;
    if (confirm !== password) nextErrors.confirm = "Passwords don't match";
    if (!agreedToTerms) nextErrors.form = 'Please accept the Terms & Conditions';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    register.mutate(
      { email: trimmedEmail, username: trimmedUsername, password },
      {
        onSuccess: () => router.push('/(auth)/otp_verification'),
        onError: (error) =>
          setErrors({
            form: errorMessage(error, {
              409: 'An account with this email or username already exists',
            }),
          }),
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
        locations={[0, 0.5283744931221008, 1]}
        start={{ x: 0.5066225095666608, y: 2.1216214924629426 }}
        end={{ x: 0.4817880720728507, y: 0.7027026112560453 }}
        className="absolute left-0 right-0 top-0 h-full"
      />
      <AuthCard page="register">
        <View className="flex w-full flex-col items-center justify-center gap-5">
          <Text className="font-instrument text-2xl text-white/70">Create your account</Text>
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
              label="Username"
              secureTextEntry={false}
              placeholder="Username"
              value={username}
              onChangeText={setUsername}
              autoCapitalize="none"
              error={errors.username}
            />
            <CustomInput
              label="Password"
              secureTextEntry={true}
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              error={errors.password}
            />
            <CustomInput
              label="Confirm Password"
              secureTextEntry={true}
              placeholder="Confirm Password"
              value={confirm}
              onChangeText={setConfirm}
              error={errors.confirm}
            />
          </View>
          {errors.form && (
            <Text className="w-full font-promptLight text-sm text-red-500">{errors.form}</Text>
          )}
          <CustomButton
            value={register.isPending ? <ActivityIndicator color="#fff" /> : 'Create account'}
            disabled={register.isPending}
            onPress={handleRegister}
          />
        </View>
      </AuthCard>
    </ScrollView>
  );
}
