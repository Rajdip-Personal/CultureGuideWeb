import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="auto" />
      <Stack>
        <Stack.Screen
          name="index"
          options={{
            title: 'Culture Guide',
            headerShown: true,
          }}
        />
        <Stack.Screen
          name="map-preview"
          options={{
            title: 'Map Preview',
            headerShown: true,
          }}
        />
        <Stack.Screen
          name="cities"
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="exhibits"
          options={{
            headerShown: false,
          }}
        />
      </Stack>
    </>
  );
}
