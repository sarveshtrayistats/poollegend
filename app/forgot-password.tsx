import { router, useLocalSearchParams } from 'expo-router';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';

export default function ForgotPassword() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isExpired = mode === 'expired';

  return (
    <ForgotPasswordScreen
    title={isExpired ? 'Reset Password' : 'Forgot Password?'}
      subtitle={
        isExpired
          ? 'Your password has expired. Enter your email and we will send you a code to set a new one.'
          : "Enter your email and we'll send you a code to reset your password."
      }
      onBack={() => router.back()}
      onResetLinkSent={(identifier, userId) =>
        router.push({ pathname: '/forgot-password-otp', params: { identifier, userId } })
      }
    />
  );
}