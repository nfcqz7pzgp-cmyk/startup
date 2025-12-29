import React from 'react';
import { Stack } from 'expo-router';
import { useAuthStore } from '../src/stores/authStore';

export default function RootLayout() {
  const { initAuth } = useAuthStore();

  React.useEffect(() => {
    initAuth();
  }, []);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="auth/login" />
      <Stack.Screen name="auth/register" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="goal-select" />
      <Stack.Screen name="focus-mode" />
      <Stack.Screen name="photo-capture" />
      <Stack.Screen name="verification-result" />
    </Stack>
  );
}
