import { Redirect } from 'expo-router';
import { useIsAuthenticated } from '@/store/session';

export default function Index() {
  const isAuthenticated = useIsAuthenticated();
  return <Redirect href={isAuthenticated ? '/(tabs)/home' : '/(auth)'} />;
}
