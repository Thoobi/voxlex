import { View, Text, ScrollView } from 'react-native';

import { StatusBar } from 'expo-status-bar';

export default function Home() {
  return (
    <View className="flex-1 bg-black">
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: 16,
          paddingTop: 12,
          backgroundColor: '#000000',
        }}>
        <StatusBar style="light" backgroundColor="#000000" />
        <Text className="font-instrument text-white">Hello Home</Text>
      </ScrollView>
    </View>
  );
}
