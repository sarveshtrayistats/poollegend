import { useEffect, useRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { colors } from '.././src/constants/theme';

const HEIGHT = 300;

type Props = {
  value: number; // 0..1
  disabled: boolean;
  onChange: (v: number) => void;
  onRelease: (cancelled: boolean) => void;
};

export default function PowerMeter({ value, disabled, onChange, onRelease }: Props) {
  const ref = useRef<View>(null);
  const topRef = useRef(0);
  const draggingRef = useRef(false);
  const propsRef = useRef({ disabled, onChange, onRelease });
  useEffect(() => {
    propsRef.current = { disabled, onChange, onRelease };
  });

  const ratio = (pageY: number) => Math.max(0, Math.min(1, (pageY - topRef.current) / HEIGHT));

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !propsRef.current.disabled,
      onPanResponderGrant: (e) => {
        draggingRef.current = true;
        const y = e.nativeEvent.pageY;
        ref.current?.measureInWindow((_x, top) => {
          topRef.current = top;
          propsRef.current.onChange(ratio(y));
        });
      },
      onPanResponderMove: (e) => {
        if (draggingRef.current) propsRef.current.onChange(ratio(e.nativeEvent.pageY));
      },
      onPanResponderRelease: (e) => {
        if (!draggingRef.current) return;
        draggingRef.current = false;
        // Sliding back above the meter cancels the shot.
        propsRef.current.onRelease(e.nativeEvent.pageY < topRef.current);
      },
      onPanResponderTerminate: () => {
        draggingRef.current = false;
        propsRef.current.onRelease(true);
      },
    })
  ).current;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{Math.round(value * 100)}%</Text>
      <View ref={ref} style={[styles.track, disabled && styles.disabled]} {...responder.panHandlers}>
        <View style={[styles.fill, { height: `${value * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 44, alignItems: 'center', gap: 4 },
  label: { color: colors.white, fontSize: 10, fontWeight: '700' },
  track: {
    width: 36, height: HEIGHT, borderRadius: 12, borderWidth: 2,
    borderColor: 'rgba(148,163,184,0.7)', backgroundColor: '#0B0B10', overflow: 'hidden',
  },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(220,38,38,0.6)' },
  disabled: { opacity: 0.4 },
});