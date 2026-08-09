import { Tabs } from 'expo-router';
import { useAuthstore } from '@/store/auth';
import CustomTabBar from '@/components/ui/custom/tab_bar';
import { type IconWeight, HouseIcon, BooksIcon, UserCircleIcon } from 'phosphor-react-native';

export default function TabsLayout() {
  const { username } = useAuthstore();

  const TabData = [
    { name: 'home', label: 'Home', icon: HouseIcon },
    { name: 'shelves', label: 'Shelves', icon: BooksIcon },
    { name: 'profile', label: `${username}`, icon: UserCircleIcon },
  ];

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'fade' }}>
      {TabData.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarIcon: ({
              color,
              size,
              weight,
            }: {
              focused: boolean;
              color: string;
              size: number;
              weight?: IconWeight;
            }) => <tab.icon color={color} size={size} weight={weight ?? 'regular'} />,
          }}
        />
      ))}
    </Tabs>
  );
}
