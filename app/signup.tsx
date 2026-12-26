import { router } from 'expo-router';
import SignupScreen from '../screens/SignupScreen';

export default function Signup() {
  return (
    <SignupScreen
      onSignupSuccess={(email, userId) =>
        router.push({ pathname: '/signup-otp', params: { email, userId } })
      }
      onGoogleSuccess={() => router.replace('/home')}
      onNavigateToLogin={() => router.replace('/login')}
    />
  );
}