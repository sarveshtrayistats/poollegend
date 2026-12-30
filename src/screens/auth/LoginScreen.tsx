import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { loginUser, getErrorMessage } from '../../services/api';
import { storage } from '../../services/storage';
import { useSession } from '../../context/SessionContext';
import { EMAIL_REGEX } from '../../utils/validation';

export default function LoginScreen() {
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (loading) return;
    setError('');
    if (!email.trim()) return setError('Email is required');
    if (!EMAIL_REGEX.test(email.trim())) return setError('Enter a valid email');
    if (!password) return setError('Password is required');

    setLoading(true);
    try {
      const response = await loginUser(email, password);
      const outer = response.data;
      const data = outer?.result ?? outer;

      if (data?.isPasswordExpired === true) {
        setError(data?.message || 'Your password has expired. Please reset your password.');
        router.push({ pathname: '/forgot-password', params: { mode: 'expired' } });
        return;
      }

      if (!(data?.success ?? outer?.success)) {
        setError(data?.message || outer?.message || 'Invalid email or password.');
        return;
      }

      const user = data?.result?.[0] ?? data?.data?.[0] ?? {};

      if (data?.isEmailVerified === false && user.id != null) {
        router.push({
          pathname: '/signup-otp',
          params: { userId: String(user.id), email: user.email || email.trim().toLowerCase() },
        });
        return;
      }

      const token = data?.token ?? data?.accessToken ?? user?.token ?? outer?.token;
      if (!token) {
        setError('Logged in, but no session was received. Please try again.');
        return;
      }

      await signIn({
        token,
        userId: String(user.id ?? ''),
        name: user.username ?? '',
        email: user.email || email.trim().toLowerCase(),
      });
      router.replace('/home');
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 400 || status === 401) setError('Incorrect email or password.');
      else setError(getErrorMessage(err, 'Network error. Please try again.'));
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
            <Text style={styles.title}>Welcome Back!</Text>
            <Text style={styles.sub}>Log in to continue playing</Text>

            <Text style={styles.label}>Email</Text>
            <View style={styles.field}>
              <Ionicons name="mail-outline" size={18} color="#94A3B8" />
              <TextInputShim
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <Text style={styles.label}>Password</Text>
            <View style={styles.field}>
              <Ionicons name="lock-closed-outline" size={18} color="#94A3B8" />
              <TextInputShim value={password} onChangeText={setPassword} placeholder="Password" secureTextEntry />
            </View>

            <Pressable style={styles.forgot} onPress={() => router.push('/forgot-password')} hitSlop={8}>
              <Text style={styles.link}>Forgot Password?</Text>
            </Pressable>

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Pressable onPress={submit} disabled={loading} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Login</Text>}
            </Pressable>

            <View style={styles.switchRow}>
              <Text style={styles.muted}>Don't have an account? </Text>
              <Pressable onPress={() => router.push('/signup')} hitSlop={8}>
                <Text style={styles.link}>Sign Up</Text>
              </Pressable>
            </View>
          </LinearGradient>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

// Plain text input, kept inline so this file needs no extra component yet.
import { TextInput, TextInputProps } from 'react-native';
function TextInputShim(props: TextInputProps) {
  return <TextInput placeholderTextColor="#94A3B8" style={styles.input} {...props} />;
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
  forgot: { alignSelf: 'flex-end', marginTop: 10, marginBottom: 12 },
  link: { color: '#0EA5E9', fontWeight: '800' },
  muted: { color: '#64748B', fontWeight: '500' },
  error: { color: '#EF4444', textAlign: 'center', marginBottom: 10, fontWeight: '700' },
  button: { height: 52, borderRadius: 26, backgroundColor: '#0EA5E9', alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '900', fontSize: 17 },
  pressed: { opacity: 0.85 },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
});