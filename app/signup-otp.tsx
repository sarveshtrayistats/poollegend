import { router, useLocalSearchParams } from 'expo-router';
import SignupOtpScreen from '../screens/SignupOtpScreen';

export default function SignupOtp() {
  // Route params always arrive as strings.
  const { email, userId } = useLocalSearchParams<{ email: string; userId: string }>();

  return (
    <SignupOtpScreen
      email={email ?? ''}
      userId={userId ?? ''}
      onBack={() => router.back()}
      onBackToLogin={() => router.replace('/login')}
    />
  );
}