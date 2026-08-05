import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';

interface AnimatedSplashProps {
  onFinish: () => void;
}

export default function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const text = 'VoxLex';
  const letters = text.split('');

  // Clean trigger to call onFinish after the letters finish animating
  useEffect(() => {
    const totalDuration = letters.length * 100 + 800; // delay step * length + animation duration
    const timer = setTimeout(() => {
      onFinish();
    }, totalDuration);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View className="flex-1 items-center justify-center">
      <StatusBar style="light" />
      <LinearGradient
        colors={['#424141', '#282727', '#0a0a0a']}
        locations={[0, 0.5283744931221008, 1]}
        start={{ x: 0.5066225095666608, y: 2.1216214924629426 }}
        end={{ x: 0.4817880720728507, y: 0.7027026112560453 }}
        className="absolute left-0 right-0 top-0 h-full"
      />

      {/* Container row keeping letters perfectly aligned */}
      <View className="flex-row">
        {letters.map((letter, index) => (
          <Animated.Text
            key={index}
            // Each letter is delayed by an extra 100ms
            entering={FadeInDown.duration(800).delay(index * 100)}
            exiting={FadeOut.duration(200)}
            className="font-instrument text-5xl text-white">
            {letter}
          </Animated.Text>
        ))}
      </View>
    </View>
  );
}
