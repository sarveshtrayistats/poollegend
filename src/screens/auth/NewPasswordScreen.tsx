import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import PasswordStrengthBar from '../../components/ui/PasswordStrengthBar';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { getErrorMessage, resetPassword } from '../../services/api';
import { validateStrongPassword } from '../../utils/passwordValidation';

type Props = { userId: string; otp: string };

export default function NewPasswordScreen({ userId, otp }: Props) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (loading) return;
    setError('');
    if (!password || !confirm) return setError('Please fill in both password fields');
    const check = validateStrongPassword(password);
    if (!check.isValid) return setError(check.error);
    if (password !== confirm) return setError('Passwords do not match');

    setLoading(true);
    try {
      const response = await resetPassword(userId, otp, password);
      const result = response.data?.result;
      if (!result?.success) {
        setError(result?.message || 'Could not update password. Please try again.');
        return;
      }
      setDone(true);
    } catch (err: any) {
      setError(getErrorMessage(err, 'Could not update your password. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Pressable style={styles.back} onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="chevron-back" size={22} color="#1A2B56" />
          </Pressable>

          <LinearGradient
            colors={['rgba(255,255,255,0.95)', 'rgba(224,242,254,0.85)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.card}
          >
            <Text style={styles.title}>New Password</Text>
            <Text style={styles.sub}>Choose a new password for your account.</Text>

            <Text style={styles.label}>New Password</Text>
            <View style={styles.field}>
              <Ionicons name="lock-closed-outline" size={18} color="#94A3B8" />
              <TextInput value={password} onChangeText={setPassword} placeholder="New password" placeholderTextColor="#94A3B8" secureTextEntry style={styles.input} />
            </View>
            <Text style={styles.label}>New Password</Text>
            <View style={styles.field}>
              <Ionicons name="lock-closed-outline" size={18} color="#94A3B8" />
              <TextInput value={password} onChangeText={setPassword} placeholder="New password" placeholderTextColor="#94A3B8" secureTextEntry style={styles.input} />
            </View>
            <PasswordStrengthBar password={password} hideHint={!!error} />

            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.field}>
              <Ionicons name="lock-closed-outline" size={18} color="#94A3B8" />
              <TextInput value={confirm} onChangeText={setConfirm} placeholder="Confirm password" placeholderTextColor="#94A3B8" secureTextEntry style={styles.input} />
            </View>

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Pressable onPress={submit} disabled={loading} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Reset Password</Text>}
            </Pressable>
          </LinearGradient>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={done} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.popup}>
            <Ionicons name="checkmark-circle" size={48} color="#22C55E" />
            <Text style={styles.popupTitle}>Password Updated</Text>
            <Text style={styles.popupText}>Your password has been changed. Log in with your new password.</Text>
            <Pressable
              onPress={() => {
                setDone(false);
                router.replace('/login');
              }}
              style={styles.button}
            >
              <Text style={styles.buttonText}>Go to Login</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1A2B56' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  back: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', marginBottom: 14 },
  card: { borderRadius: 32, padding: 22, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.8)' },
  title: { color: '#1A2B56', fontSize: 26, fontWeight: '900', textAlign: 'center' },
  sub: { color: '#64748B', textAlign: 'center', marginTop: 6, marginBottom: 22, fontWeight: '600' },
  label: { color: '#1A2B56', fontWeight: '700', marginTop: 8, marginBottom: 6 },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 14,
    borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: '#CBD5E1',
  },
  input: { flex: 1, color: '#0F172A', fontSize: 15, fontWeight: '600' },
  error: { color: '#EF4444', textAlign: 'center', marginTop: 12, fontWeight: '700' },
  button: { height: 52, borderRadius: 26, backgroundColor: '#0EA5E9', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontWeight: '900', fontSize: 17 },
  pressed: { opacity: 0.85 },
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  popup: { width: '100%', maxWidth: 360, backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, alignItems: 'center', gap: 10 },
  popupTitle: { color: '#1A2B56', fontSize: 24, fontWeight: '900' },
  popupText: { color: '#64748B', textAlign: 'center', fontWeight: '600' },
});