import { Stack } from 'expo-router';

export default function ModernArtGalleryLayout() {
  return (
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Modern Art Gallery',
          headerShown: true,
        }}
      />
      <Stack.Screen
        name="musee-orsay"
        options={{
          title: 'Musée d\'Orsay',
          headerShown: true,
        }}
      />
    </Stack>
  );
}
