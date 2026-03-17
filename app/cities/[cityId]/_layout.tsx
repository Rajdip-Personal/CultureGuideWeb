import { Tabs } from 'expo-router';
import { useLocalSearchParams } from 'expo-router';
import { Text } from 'react-native';

export default function CityLayout() {
  const { cityId } = useLocalSearchParams<{ cityId: string }>();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: '#8E8E93',
        headerShown: true,
        tabBarStyle: {
          height: 60,
          paddingTop: 8,
          paddingBottom: 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Overview',
          tabBarLabel: 'Overview',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>🏠</Text>,
          headerTitle: cityId ? cityId.charAt(0).toUpperCase() + cityId.slice(1) : 'City Hub',
        }}
      />
      <Tabs.Screen
        name="itinerary"
        options={{
          title: 'Itinerary',
          tabBarLabel: 'Itinerary',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>📅</Text>,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="exhibits"
        options={{
          title: 'Exhibits',
          tabBarLabel: 'Exhibits',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>🏛️</Text>,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="restaurants"
        options={{
          title: 'Restaurants',
          tabBarLabel: 'Restaurants',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>🍽️</Text>,
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 24, color }}>⚙️</Text>,
          headerShown: false,
        }}
      />
    </Tabs>
  );
}
