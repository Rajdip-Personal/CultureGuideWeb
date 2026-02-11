import { Stack } from 'expo-router';

export default function ExhibitsLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Exhibits',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="modern-art-gallery"
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
}
