import { StyleSheet, Text, View } from 'react-native';
import { evaluatePasswordStrength, validateStrongPassword } from '../../utils/passwordValidation';

type Props = {
  password: string;
  fullName?: string;
  email?: string;
  hideHint?: boolean;
};

const LEVELS = {
  weak: { label: 'Weak', color: '#EF4444', width: '33%' },
  medium: { label: 'Medium', color: '#F59E0B', width: '66%' },
  strong: { label: 'Strong', color: '#22C55E', width: '100%' },
} as const;

export default function PasswordStrengthBar({ password, fullName = '', email = '', hideHint = false }: Props) {
  if (!password) return null;

  const strength = evaluatePasswordStrength(password, fullName, email);
  const cfg = LEVELS[strength];
  const hint = validateStrongPassword(password, fullName, email).error;

  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        <View style={[styles.fill, { width: cfg.width, backgroundColor: cfg.color }]} />
      </View>
      <View style={styles.row}>
        <Text style={[styles.label, { color: cfg.color }]}>{cfg.label}</Text>
      </View>
      {!hideHint && strength === 'weak' && !!hint && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, marginBottom: 4 },
  track: {
    height: 6, borderRadius: 3, backgroundColor: 'rgba(148,163,184,0.35)', overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 3 },
  row: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 4 },
  label: { fontSize: 12, fontWeight: '800' },
  hint: { color: '#64748B', fontSize: 12, fontWeight: '600', marginTop: 4 },
});