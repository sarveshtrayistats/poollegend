import { useLocalSearchParams } from 'expo-router';
import ForgotPasswordOtpScreen from '../src/screens/auth/ForgotPasswordOtpScreen';

export default function ForgotPasswordOtp() {
  const { identifier, userId } = useLocalSearchParams<{ identifier?: string; userId?: string }>();
  return <ForgotPasswordOtpScreen identifier={identifier ?? ''} userId={userId ?? ''} />;
}