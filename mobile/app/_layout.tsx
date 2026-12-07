import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect } from 'react';
import { Alert } from 'react-native';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { LoadingView } from '@/components/ui';
import { PreviewProvider } from '@/components/PreviewProvider';
import { ThemeProvider, useTheme } from '@/theme';
import { applyOta, useOtaAutoUpdate } from '@/updates/useOtaUpdate';

function RootNav() {
  const { ready, authenticated } = useAuth();
  const t = useTheme();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!ready) return;
    const inAuthFlow = segments[0] === 'login';
    if (!authenticated) {
      if (!inAuthFlow) router.replace('/login');
    } else if (inAuthFlow) {
      if (router.canDismiss?.()) router.dismissAll();
      router.replace('/(tabs)/tasks');
    }
  }, [ready, authenticated, segments, router]);

  if (!ready) return <LoadingView label="Loading…" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: t.bg },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="task/[id]" />
      <Stack.Screen name="project/[id]" />
      <Stack.Screen name="new-task" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="new-project" />
      <Stack.Screen name="models" />
      <Stack.Screen name="model-form" />
      <Stack.Screen name="git-identities" />
      <Stack.Screen name="git-identity-form" />
      <Stack.Screen name="git-oauth" />
    </Stack>
  );
}

function Themed() {
  const t = useTheme();
  useOtaAutoUpdate(useCallback(() => {
    Alert.alert('New version available', 'The update is downloaded. Restart the app to apply it.', [
      { text: 'Later' },
      { text: 'Restart now', onPress: () => { void applyOta(); } },
    ]);
  }, []));
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <PreviewProvider>
        <RootNav />
      </PreviewProvider>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <ThemeProvider>
          <AuthProvider>
            <Themed />
          </AuthProvider>
        </ThemeProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
