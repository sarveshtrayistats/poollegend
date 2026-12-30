import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { getErrorMessage, resendSignupOtp, verifySignupOtp } from '../../services/api';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 45;

type Props = { userId: string; email: string };

export default function SignupOtpScreen({ userId, email }: Props) {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [welcome, setWelcome] = useState(false);
  const boxes = useRef<any[]>([]);

  // Resend countdown.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  const clearBoxes = () => {
    setOtp(Array(OTP_LENGTH).fill(''));
    boxes.current[0]?.focus();
  };

  const onChangeDigit = (text: string, index: number) => {
    const digits = text.replace(/\D/g, '');
    if (error) setError('');
    const next = [...otp];

    if (!digits) {
      next[index] = '';
      setOtp(next);
      return;
    }
    // A paste spreads across the boxes.
    if (digits.length > 1) {
      digits.slice(0, OTP_LENGTH - index).split('').forEach((d, i) => {
        next[index + i] = d;
      });
      setOtp(next);
      boxes.current[Math.min(index + digits.length, OTP_LENGTH) - 1]?.focus();
      return;
    }
    next[index] = digits;
    setOtp(next);
    if (index < OTP_LENGTH - 1) boxes.current[index + 1]?.focus();
  };

  const onKeyPress = (key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      const next = [...otp];
      next[index - 1] = '';
      setOtp(next);
      boxes.current[index - 1]?.focus();
    }
  };

  const verify = async () => {
    const code = otp.join('');
    if (code.length !== OTP_LENGTH) {
      setError(`Enter the complete ${OTP_LENGTH}-digit code`);
      return;
    }
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const response = await verifySignupOtp(userId, code);
      const result = response.data?.result;
      if (result?.success) {
        setWelcome(true);
      } else {
        setError(result?.message || 'Invalid code');
        clearBoxes();
      }
    } catch (err: any) {
      setError(getErrorMessage(err, 'Could not verify the code. Please try again.'));
      clearBoxes();
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    if (secondsLeft > 0) return;
    setError('');
    try {
      await resendSignupOtp(userId, email);
      setInfo('A new code was sent to your email.');
      setSecondsLeft(RESEND_SECONDS);
      clearBoxes();
    } catch {
      setError('Could not resend the code. Please try again.');
    }
  };

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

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
            <Text style={styles.title}>Verify Your Account</Text>
            <Text style={styles.sub}>Enter the {OTP_LENGTH}-digit code we sent to {email} to activate your account.</Text>

            <View style={styles.row}>
              {otp.map((d, i) => (
                <TextInput
                  key={i}
                  ref={(el) => {
                    boxes.current[i] = el;
                  }}
                  value={d}
                  onChangeText={(t) => onChangeDigit(t, i)}
                  onKeyPress={(e) => onKeyPress(e.nativeEvent.key, i)}
                  keyboardType="number-pad"
                  maxLength={OTP_LENGTH}
                  textAlign="center"
                  style={[styles.box, !!error && styles.boxError]}
                />
              ))}
            </View>

            {!!error && <Text style={styles.error}>{error}</Text>}
            {!!info && <Text style={styles.info}>{info}</Text>}

            <Pressable onPress={verify} disabled={loading} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Verify</Text>}
            </Pressable>

            <View style={styles.center}>
              {secondsLeft > 0 ? (
                <Text style={styles.muted}>Resend code in {formatTime(secondsLeft)}</Text>
              ) : (
                <Pressable onPress={resend} hitSlop={8}>
                  <Text style={styles.link}>Resend code</Text>
                </Pressable>
              )}
            </View>
          </LinearGradient>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={welcome} transparent animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.popup}>
            <Ionicons name="checkmark-circle" size={48} color="#22C55E" />
            <Text style={styles.popupTitle}>Welcome!</Text>
            <Text style={styles.popupText}>Your account is verified. Log in to start playing.</Text>
            <Pressable
              onPress={() => {
                setWelcome(false);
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
  back: {
    width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFFFFF', marginBottom: 14,
  },
  card: { borderRadius: 32, padding: 22, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.8)' },
  title: { color: '#1A2B56', fontSize: 26, fontWeight: '900', textAlign: 'center' },
  sub: { color: '#64748B', textAlign: 'center', marginTop: 6, marginBottom: 22, fontWeight: '600' },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  box: {
    flex: 1, height: 56, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.9)',
    borderWidth: 1.5, borderColor: '#CBD5E1', color: '#0F172A', fontSize: 22, fontWeight: '800',
  },
  boxError: { borderColor: '#EF4444' },
  error: { color: '#EF4444', textAlign: 'center', marginTop: 12, fontWeight: '700' },
  info: { color: '#10B981', textAlign: 'center', marginTop: 12, fontWeight: '700' },
  button: { height: 52, borderRadius: 26, backgroundColor: '#0EA5E9', alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontWeight: '900', fontSize: 17 },
  pressed: { opacity: 0.85 },
  center: { alignItems: 'center', marginTop: 16 },
  muted: { color: '#64748B', fontWeight: '500' },
  link: { color: '#0EA5E9', fontWeight: '800' },
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  popup: { width: '100%', maxWidth: 360, backgroundColor: '#FFFFFF', borderRadius: 28, padding: 24, alignItems: 'center', gap: 10 },
  popupTitle: { color: '#1A2B56', fontSize: 24, fontWeight: '900' },
  popupText: { color: '#64748B', textAlign: 'center', fontWeight: '600' },
});