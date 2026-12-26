import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Props = { disabled: boolean; onNudge: (delta: number) => void };

export default function FineAim({ disabled, onNudge }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>FINE AIM</Text>
      <Pressable style={[styles.btn, disabled && styles.disabled]} disabled={disabled} onPress={() => onNudge(-0.0045)}>
        <Ionicons name="chevron-up" size={20} color="#fff" />
      </Pressable>
      <Pressable style={[styles.btn, disabled && styles.disabled]} disabled={disabled} onPress={() => onNudge(0.0045)}>
        <Ionicons name="chevron-down" size={20} color="#fff" />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 6 },
  label: { color: 'rgba(255,255,255,0.6)', fontSize: 8, fontWeight: '600', letterSpacing: 1.5 },
  btn: {
    width: 44, height: 44, borderRadius: 10,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  disabled: { opacity: 0.4 },
});