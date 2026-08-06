import { Stack } from 'expo-router';
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot_password" />
      <Stack.Screen name="otp_verification" />
    </Stack>
  );
}
