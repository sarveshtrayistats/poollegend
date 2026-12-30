import { router } from 'expo-router';
import { useCallback } from 'react';
import SplashScreen from '../src/screens/SplashScreen';
import { checkAndStartPlayUpdate } from '../src/services/appUpdate';
import { storage } from '../src/services/storage';

export default function Index() {
  const onFinish = useCallback(async () => {
    if (await checkAndStartPlayUpdate()) return;
    const token = await storage.getToken();
    router.replace(token ? '/home' : '/login');
  }, []);

  return <SplashScreen onFinish={onFinish} />;
}