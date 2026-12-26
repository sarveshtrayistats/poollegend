import { router } from 'expo-router';
import SplashScreen from '@/screens/SplashScreen';
import { checkAndStartPlayUpdate } from '@/services/appUpdate';
import { storage } from '.././src/services/storage';

export default function Index() {
  const onSplashDone = async () => {
    if (await checkAndStartPlayUpdate()) return; // Play's update screen is open
    const token = await storage.getToken();
    router.replace(token ? '/home' : '/login');
  };

  return <SplashScreen onFinish={onSplashDone} />;
}