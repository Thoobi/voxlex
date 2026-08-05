import { View } from 'react-native';
import { ReactNode } from 'react';
import { LinearGradient } from 'expo-linear-gradient';

interface AuthCardProps {
  children: ReactNode;
}

export default function AuthCard({ children }: AuthCardProps) {
  return (
    <View className="border-base-border min-h-[400px] w-full rounded-lg border">
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        locations={[0, 0.5283744931221008, 1]}
        start={{ x: 0.5066225095666608, y: 2.1216214924629426 }}
        end={{ x: 0.4817880720728507, y: 0.7027026112560453 }}
        className="absolute left-0 right-0 top-0 h-full rounded-lg"
      />
      <View className="px-5 py-10">{children}</View>
    </View>
  );
}
