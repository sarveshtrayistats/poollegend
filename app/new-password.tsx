import { useLocalSearchParams } from 'expo-router';
import NewPasswordScreen from '../src/screens/auth/NewPasswordScreen';

export default function NewPassword() {
  const { userId, otp } = useLocalSearchParams<{ userId?: string; otp?: string }>();
  return <NewPasswordScreen userId={userId ?? ''} otp={otp ?? ''} />;
}