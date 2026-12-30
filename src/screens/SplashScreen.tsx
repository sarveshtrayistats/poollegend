import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

const LOADING_DURATION = 3500;

const TITLE = [
  { char: 'P', color: '#FF3B30' },
  { char: 'O', color: '#FFD700' },
  { char: 'O', color: '#007AFF' },
  { char: 'L', color: '#4CD964' },
  { char: 'P', color: '#FF9500' },
  { char: 'R', color: '#5856D6' },
  { char: 'O', color: '#FF3B30' },
  { char: 'S', color: '#FFD700' },
];

type Props = { onFinish: () => void };

export default function SplashScreen({ onFinish }: Props) {
  const { width, height } = useWindowDimensions();
  const [percent, setPercent] = useState(0);

  const tiles = useRef(TITLE.map(() => new Animated.Value(0))).current;
  const progress = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Tiles fly in one after another, then settle.
    Animated.stagger(
      90,
      tiles.map((v) =>
        Animated.timing(v, { toValue: 1, duration: 700, easing: Easing.out(Easing.back(1.2)), useNativeDriver: true })
      )
    ).start();

    // Soft pulsing glow behind the title.
    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 1500, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    glowLoop.start();

    // Progress bar drives the percent label and ends the splash.
    const id = progress.addListener(({ value }) => setPercent(Math.round(value * 100)));
    Animated.timing(progress, {
      toValue: 1,
      duration: LOADING_DURATION,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) onFinish();
    });

    return () => {
      progress.removeListener(id);
      progress.stopAnimation();
      glowLoop.stop();
    };
  }, [onFinish, progress, glow, tiles]);

  const barWidth = width * 0.75;
  const glowScale = glow.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.3] });
  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.55] });
  const fill = progress.interpolate({ inputRange: [0, 1], outputRange: [0, barWidth] });

  return (
    <View style={[styles.container, { width, height }]}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          {
            width: width * 0.9,
            height: width * 0.9,
            borderRadius: (width * 0.9) / 2,
            opacity: glowOpacity,
            transform: [{ scale: glowScale }],
          },
        ]}
      />

      <View style={styles.titleRow}>
        {TITLE.map((t, i) => {
          const anim = tiles[i];
          const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-300, 0] });
          const opacity = anim.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.8, 1] });
          return (
            <Animated.View
              key={`${t.char}-${i}`}
              style={[styles.tile, { backgroundColor: t.color, opacity, transform: [{ translateY }] }]}
            >
              <Text style={styles.tileChar}>{t.char}</Text>
            </Animated.View>
          );
        })}
      </View>

      <View style={[styles.progressWrap, { bottom: height * 0.08 }]}>
        <View style={[styles.track, { width: barWidth }]}>
          <Animated.View style={[styles.fill, { width: fill }]} />
        </View>
        <Text style={styles.loading}>LOADING... {percent}%</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#070f1e', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  glow: { position: 'absolute', backgroundColor: '#1B7F3A', shadowColor: '#4cc9f0', shadowOpacity: 0.9, shadowRadius: 50 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', maxWidth: '92%', gap: 6 },
  tile: {
    width: 46, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center',
    borderBottomWidth: 5, borderBottomColor: 'rgba(0,0,0,0.45)',
  },
  tileChar: { fontSize: 28, fontWeight: '900', color: '#FFFFFF' },
  progressWrap: { position: 'absolute', alignItems: 'center' },
  track: {
    height: 14, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.25)', overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 10, backgroundColor: '#4cc9f0' },
  loading: { marginTop: 10, color: '#8a99ad', fontWeight: '800', letterSpacing: 1.5 },
});