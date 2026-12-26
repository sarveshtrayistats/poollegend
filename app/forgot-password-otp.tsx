import { router, useLocalSearchParams } from 'expo-router';
import ForgotPasswordOtpScreen from '../screens/ForgotPasswordOtpScreen';

export default function ForgotPasswordOtp() {
  const { identifier, userId } = useLocalSearchParams<{ identifier?: string; userId?: string }>();

  return (
    <ForgotPasswordOtpScreen
      identifier={identifier ?? ''}
      userId={userId ?? ''}
      onBack={() => router.back()}
      onBackToLogin={() => router.replace('/login')}
      onVerified={(otp) =>
        router.push({ pathname: '/new-password', params: { userId, otp } })
      }
    />
  );
}