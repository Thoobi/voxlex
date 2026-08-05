import { Tabs } from 'expo-router';
import CustomTabBar from '@/components/ui/custom/tab_bar';

const TabData = [
  { name: 'index', label: 'Home' },
  { name: 'history', label: 'Deliveries' },
  { name: 'wallet', label: 'Wallet' },
  { name: 'profile', label: 'Profile' },
];

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'shift' }}>
      {TabData.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            // tabBarIcon: ({ color, size }) => <tab.icon size={size} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
