import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import PasswordStrengthBar from '../../components/ui/PasswordStrengthBar';
import { validateStrongPassword } from '../../utils/passwordValidation';
import {
  ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, TextInputProps, View,
} from 'react-native';
import { getErrorMessage, signupUser, GAME_PLATFORM } from '../../services/api';
import { storage } from '../../services/storage';
import { EMAIL_REGEX } from '../../utils/validation';

// The backend returns the new user as body.result.result[0].id. An id of 0 means not created.
function getNewUserId(body: any): string {
  const inner = body?.result?.result ?? body?.result;
  const first = Array.isArray(inner) ? inner[0] : null;
  const raw = first?.id ?? body?.result?.id ?? body?.id;
  const n = Number(raw);
  return raw != null && Number.isInteger(n) && n > 0 ? String(n) : '';
}

export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (loading) return;
    setError('');
    if (!name.trim()) return setError('Full name is required');
    if (!EMAIL_REGEX.test(email.trim())) return setError('Enter a valid email');
    const check = validateStrongPassword(password, name, email);
    if (!check.isValid) return setError(check.error);
    if (password !== confirm) return setError('Passwords do not match');

    setLoading(true);
    try {
      const storedRef = await storage.getReferralId();
      const referId = Number(storedRef);

      const response = await signupUser({
        username: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        platform_type: GAME_PLATFORM,
        refer_id: Number.isInteger(referId) && referId > 0 ? referId : 0,
      });
      const body = response.data;

      if (body?.success === false || body?.result?.success === false) {
        setError(body?.result?.message || body?.message || 'Could not create your account.');
        return;
      }

      const userId = getNewUserId(body);
      if (!userId) {
        setError('Account created but could not read user ID. Please contact support.');
        return;
      }

      router.push({ pathname: '/signup-otp', params: { email: email.trim().toLowerCase(), userId } });
    } catch (err: any) {
      setError(getErrorMessage(err, 'Could not create your account. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.kicker}>POOL PRO</Text>
          <LinearGradient
            colors={['rgba(255,255,255,0.95)', 'rgba(224,242,254,0.85)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.card}
          >
            <Text style={styles.title}>Create Account</Text>
            <Text style={styles.sub}>Join now and start playing!</Text>

            <Text style={styles.label}>Full Name</Text>
            <Field icon="person-outline" value={name} onChangeText={setName} placeholder="Your name" autoCapitalize="words" />

            <Text style={styles.label}>Email</Text>
            <Field icon="mail-outline" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />

            <Text style={styles.label}>Password</Text>
            <Field icon="lock-closed-outline" value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry />
            <Text style={styles.label}>Password</Text>
            <Field icon="lock-closed-outline" value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry />
            <PasswordStrengthBar password={password} fullName={name} email={email} hideHint={!!error} />

            <Text style={styles.label}>Confirm Password</Text>
            <Text style={styles.label}>Confirm Password</Text>
            <Field icon="lock-closed-outline" value={confirm} onChangeText={setConfirm} placeholder="Confirm password" secureTextEntry />

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Pressable onPress={submit} disabled={loading} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign Up</Text>}
            </Pressable>

            <View style={styles.switchRow}>
              <Text style={styles.muted}>Already have an account? </Text>
              <Pressable onPress={() => router.replace('/login')} hitSlop={8}>
                <Text style={styles.link}>Login</Text>
              </Pressable>
            </View>
          </LinearGradient>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({ icon, ...props }: TextInputProps & { icon: keyof typeof Ionicons.glyphMap }) {
  return (
    <View style={styles.field}>
      <Ionicons name={icon} size={18} color="#94A3B8" />
      <TextInput placeholderTextColor="#94A3B8" style={styles.input} {...props} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#1A2B56' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  kicker: { color: '#FFD23F', fontSize: 28, fontWeight: '900', textAlign: 'center', letterSpacing: 2, marginBottom: 16 },
  card: { borderRadius: 32, padding: 22, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.8)' },
  title: { color: '#1A2B56', fontSize: 26, fontWeight: '900', textAlign: 'center' },
  sub: { color: '#64748B', textAlign: 'center', marginTop: 4, marginBottom: 18, fontWeight: '600', fontSize: 14 },
  label: { color: '#1A2B56', fontWeight: '700', marginTop: 8, marginBottom: 6 },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 14,
    borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: '#CBD5E1',
  },
  input: { flex: 1, color: '#0F172A', fontSize: 15, fontWeight: '600' },
  error: { color: '#EF4444', textAlign: 'center', marginTop: 10, marginBottom: 4, fontWeight: '700' },
  button: { height: 52, borderRadius: 26, backgroundColor: '#0EA5E9', alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  buttonText: { color: '#fff', fontWeight: '900', fontSize: 17 },
  pressed: { opacity: 0.85 },
  muted: { color: '#64748B', fontWeight: '500' },
  link: { color: '#0EA5E9', fontWeight: '800' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
});