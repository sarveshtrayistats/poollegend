import { useEffect, useRef } from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../constants/theme';

const HEIGHT = 300;
 

type Props = {
  value: number; // 0..1
  disabled: boolean;
  onChange: (v: number) => void;
  onRelease: (cancelled: boolean) => void;
};

export default function PowerMeter({ value, disabled, onChange, onRelease }: Props) {
  const ref = useRef<any>(null);
  const topRef = useRef(0);
  const draggingRef = useRef(false);
  const propsRef = useRef({ disabled, onChange, onRelease });
  useEffect(() => {
    propsRef.current = { disabled, onChange, onRelease };
  });
  
   // Long cue that spans almost the full track and slides down with power, like the web version.
  const CUE_LEN = HEIGHT - 16;
  const cueShift = value * (HEIGHT - CUE_LEN - 8);
  const ratio = (pageY: number) => Math.max(0, Math.min(1, (pageY - topRef.current) / HEIGHT));

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !propsRef.current.disabled,
      onPanResponderGrant: (e) => {
        draggingRef.current = true;
        const y = e.nativeEvent.pageY;
        ref.current?.measureInWindow((_x: number, top: number) => {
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

  // The cue slides down the track as power grows, like the web version.
  const cueTop = value * (HEIGHT - 60);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{Math.round(value * 100)}%</Text>
      <View ref={ref} style={[styles.track, disabled && styles.disabled]} {...responder.panHandlers}>
        <View style={[styles.fill, { height: `${value * 100}%` }]} />
        {[25, 50, 75].map((t) => (
          <View key={t} style={[styles.tick, { top: `${t}%` }]} />
        ))}
       <View pointerEvents="none" style={[styles.cue, { height: CUE_LEN, transform: [{ translateY: cueShift }] }]}>
          <View style={styles.cueTip} />
          <View style={styles.cueFerrule} />
          <View style={styles.cueShaft} />
        </View>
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
  fill: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: 'rgba(220,38,38,0.35)' },
  tick: { position: 'absolute', left: 4, right: 4, height: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  cue: { position: 'absolute', top: 8, left: '50%', marginLeft: -5, width: 10, alignItems: 'center' },
  cueTip: { width: 6, height: 6, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: '#38bdf8' },
  cueFerrule: { width: 6, height: 10, backgroundColor: '#f5f5f4' },
  cueShaft: { width: 10, flex: 1, borderBottomLeftRadius: 5, borderBottomRightRadius: 5, backgroundColor: '#c8914a' },
  disabled: { opacity: 0.4 },
});