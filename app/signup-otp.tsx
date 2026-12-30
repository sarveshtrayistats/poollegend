import { useLocalSearchParams } from 'expo-router';
import SignupOtpScreen from '../src/screens/auth/SignupOtpScreen';

export default function SignupOtp() {
  const { email, userId } = useLocalSearchParams<{ email?: string; userId?: string }>();
  return <SignupOtpScreen email={email ?? ''} userId={userId ?? ''} />;
}