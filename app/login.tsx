import LoginScreen from '@/screens/loginscreen';
import { router } from 'expo-router';
import { markLoginRewardPending } from '../services/rewardPopup';

export default function Login() {
  return (
    <LoginScreen
      onLoginSuccess={async () => {
        await markLoginRewardPending();
        router.replace('/home');
      }}   
      onNavigateToSignUp={() => router.push('/signup')}
      onNavigateToForgotPassword={() => router.push('/forgot-password')}
    />
  );
}