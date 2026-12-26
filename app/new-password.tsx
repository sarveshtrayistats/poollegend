import { router, useLocalSearchParams } from 'expo-router';
import NewPasswordScreen from '../screens/NewPasswordScreen';

export default function NewPassword() {
  const { userId, otp } = useLocalSearchParams<{ userId?: string; otp?: string }>();

  return (
    <NewPasswordScreen
      userId={userId ?? ''}
      otp={otp ?? ''}
      onBack={() => router.back()}
      onPasswordReset={() => router.replace('/login')}
    />
  );
}
