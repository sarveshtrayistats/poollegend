import { useState } from 'react';
import { GestureResponderEvent, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

type Spin = { x: number; y: number };
type Props = { spin: Spin; onChange: (s: Spin) => void; disabled: boolean };

const PRESETS = [[-1, 0], [0, -1], [0, 0], [0, 1], [1, 0]];
const BIG = 220;

function Ball({ spin, size, ring }: { spin: Spin; size: number; ring: number }) {
  return (
    <View pointerEvents="none" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#ece7da' }}>
      <View
        style={{
          position: 'absolute', width: ring, height: ring, borderRadius: ring / 2, borderWidth: ring / 5, borderColor: '#dc2626',
          left: size * (0.5 + spin.x * 0.35) - ring / 2, top: size * (0.5 + spin.y * 0.35) - ring / 2,
        }}
      />
    </View>
  );
}

export default function SpinControl({ spin, onChange, disabled }: Props) {
  const [open, setOpen] = useState(false);

  const pick = (e: GestureResponderEvent) => {
    const x = (e.nativeEvent.locationX - BIG / 2) / (BIG * 0.35);
    const y = (e.nativeEvent.locationY - BIG / 2) / (BIG * 0.35);
    const length = Math.max(1, Math.hypot(x, y));
    onChange({ x: x / length, y: y / length });
  };

  return (
    <>
      <Pressable accessibilityLabel="Choose hit point" disabled={disabled} onPress={() => setOpen(true)} style={disabled && { opacity: 0.4 }}>
        <Ball spin={spin} size={44} ring={11} />
      </Pressable>
      <Modal transparent visible={open && !disabled} onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <View onStartShouldSetResponder={() => true} onResponderGrant={pick} onResponderMove={pick}>
            <Ball spin={spin} size={BIG} ring={48} />
          </View>
          <Text style={styles.text}>PRESET</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {PRESETS.map(([x, y]) => (
              <Pressable key={`${x},${y}`} onPress={() => onChange({ x, y })}>
                <Ball spin={{ x, y }} size={52} ring={12} />
              </Pressable>
            ))}
          </View>
          <Pressable style={styles.close} onPress={() => setOpen(false)}>
            <Text style={styles.text}>CLOSE</Text>
          </Pressable>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 24, backgroundColor: 'rgba(0,0,0,0.75)' },
  text: { color: '#fff', fontWeight: '700' },
  close: { width: 208, paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
});
