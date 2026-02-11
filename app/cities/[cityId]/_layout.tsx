import { Tabs } from 'expo-router';
import { useLocalSearchParams } from 'expo-router';

export default function CityLayout() {
  const { cityId } = useLocalSearchParams<{ cityId: string }>();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: '#8E8E93',
        headerShown: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Overview',
          tabBarLabel: 'Overview',
          tabBarIcon: () => null,
          headerTitle: cityId ? cityId.charAt(0).toUpperCase() + cityId.slice(1) : 'City Hub',
        }}
      />
      <Tabs.Screen
        name="itinerary"
        options={{
          title: 'Itinerary',
          tabBarLabel: 'Itinerary',
          tabBarIcon: () => null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="exhibits"
        options={{
          title: 'Exhibits',
          tabBarLabel: 'Exhibits',
          tabBarIcon: () => null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="restaurants"
        options={{
          title: 'Restaurants',
          tabBarLabel: 'Restaurants',
          tabBarIcon: () => null,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: () => null,
          headerShown: false,
        }}
      />
    </Tabs>
  );
}
