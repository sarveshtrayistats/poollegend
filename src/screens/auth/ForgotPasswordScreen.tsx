import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { forgotPasswordRequest, getErrorMessage } from '../../services/api';
import { EMAIL_REGEX } from '../../utils/validation';

type Props = { title: string; subtitle: string };

export default function ForgotPasswordScreen({ title, subtitle }: Props) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (loading) return;
    const value = email.trim();
    if (!value) return setError('Email is required');
    if (!EMAIL_REGEX.test(value)) return setError('Enter a valid email');
    setError('');

    setLoading(true);
    try {
      const response = await forgotPasswordRequest(value);
      const result = response.data?.result;
      if (!result?.success) {
        setError(result?.message || 'Something went wrong.');
        return;
      }
      const userId = result?.result?.[0]?.id;
      if (userId == null) {
        setError('Code sent, but the account could not be identified. Please try again.');
        return;
      }
      router.push({ pathname: '/forgot-password-otp', params: { identifier: value, userId: String(userId) } });
    } catch (err: any) {
      setError(getErrorMessage(err, 'Could not send the code. Try again.'));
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
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.sub}>{subtitle}</Text>

            <Text style={styles.label}>Email</Text>
            <View style={styles.field}>
              <Ionicons name="mail-outline" size={18} color="#94A3B8" />
              <TextInput
                value={email}
                onChangeText={(t) => {
                  setEmail(t);
                  if (error) setError('');
                }}
                placeholder="you@example.com"
                placeholderTextColor="#94A3B8"
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            {!!error && <Text style={styles.error}>{error}</Text>}

            <Pressable onPress={submit} disabled={loading} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Send Code</Text>}
            </Pressable>
          </LinearGradient>
        </ScrollView>
      </KeyboardAvoidingView>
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
  label: { color: '#1A2B56', fontWeight: '700', marginBottom: 6 },
  field: {
    flexDirection: 'row', alignItems: 'center', gap: 10, height: 52, paddingHorizontal: 14,
    borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: '#CBD5E1',
  },
  input: { flex: 1, color: '#0F172A', fontSize: 15, fontWeight: '600' },
  error: { color: '#EF4444', textAlign: 'center', marginTop: 10, fontWeight: '700' },
  button: { height: 52, borderRadius: 26, backgroundColor: '#0EA5E9', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontWeight: '900', fontSize: 17 },
  pressed: { opacity: 0.85 },
});