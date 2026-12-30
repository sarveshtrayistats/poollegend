import { useLocalSearchParams } from 'expo-router';
import ForgotPasswordScreen from '../src/screens/auth/ForgotPasswordScreen';

export default function ForgotPassword() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const expired = mode === 'expired';
  return (
    <ForgotPasswordScreen
      title={expired ? 'Reset Password' : 'Forgot Password?'}
      subtitle={
        expired
          ? 'Your password has expired. Enter your email and we will send you a code to set a new one.'
          : "Enter your email and we'll send you a code to reset your password."
      }
    />
  );
}