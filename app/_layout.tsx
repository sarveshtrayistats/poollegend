import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SessionProvider } from '../src/context/SessionContext';
import { ProgressProvider } from '../src/context/ProgressContext';

export default function RootLayout() {
  return (
    <SessionProvider>
      <ProgressProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />
      </ProgressProvider>
    </SessionProvider>
  );
}