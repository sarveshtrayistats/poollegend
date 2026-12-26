import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BallTracker from '../components/game/BallTracker';
import GameOverlay from '../components/game/GameOverlay
import SpinControl from '../components/game/SpinControl';
import TopBar from '../components/game/TopBar';
import FineAim from '../components/game/FineAim';
import PowerMeter from '../components/game/PowerMeter';
import { colors } from '../constants/theme';
import { useProgress } from '../context/ProgressContext';
import type { EngineState, EngineToNative } from '../game/bridge';
import GameWebView, { GameWebViewHandle } from '../game/GameWebView';
import { OPPONENTS, opponentNumber } from '../game/opponents';

export default function PoolGameScreen({ opponentId }: { opponentId: string }) {
  const engine = useRef<GameWebViewHandle>(null);
  const [state, setState] = useState<EngineState | null>(null);
  const [power, setPower] = useState(0);
  const [failed, setFailed] = useState(false);
  const { unlock } = useProgress();
  const number = opponentNumber(opponentId);
  const name = OPPONENTS[number - 1].name;

  const send: GameWebViewHandle['send'] = (m) => engine.current?.send(m);

  const onMessage = (m: EngineToNative) => {
    if (m.type === 'ready') send({ type: 'start', level: opponentId, nonce: Date.now() });
    else if (m.type === 'state') setState(m.state);
    else if (m.type === 'levelComplete') {
      unlock(Math.min(number + 1, OPPONENTS.length));
    }
  };

  const canShoot = state?.turn === 'player' && state.phase === 'aim' && !state.ballInHand;

  const toggle = { type: 'guide' } as const;
  const restart = () => { setPower(0); send({ type: 'restart' }); };
  const exit = () => router.back();

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar botName={name} turn={state?.turn} clock={state?.clock ?? 0} clockMax={state?.clockMax ?? 30} onRestart={restart} onExit={exit} />
      <View style={styles.row}>
        <View style={styles.side}>
          <PowerMeter
            value={power}
            disabled={!canShoot}
            onChange={(v) => { setPower(v); send({ type: 'power', value: v }); }}
            onRelease={(cancelled) => { setPower(0); send({ type: 'release', cancelled }); }}
          />
        </View>
        <View style={styles.table}>
          <GameWebView ref={engine} onMessage={onMessage} onError={() => setFailed(true)} />
          <View pointerEvents="none" style={[styles.banner, state?.tone === 'bad' && styles.bad, state?.tone === 'good' && styles.good]}>
            <Text style={styles.title}>{state?.message ?? (failed ? 'Game failed to load' : 'Loading…')}</Text>
            <Text style={styles.detail}>
              {state?.ballInHand && state.turn === 'player' ? 'Drag the white ball, then tap it to lock' : state?.detail}
            </Text>
          </View>
        </View>
        <View style={[styles.side, styles.right]}>
          {state ? <BallTracker groups={state.groups} playerBalls={state.playerBalls} botBalls={state.botBalls} /> : <View />}
          <View style={{ alignItems: 'center', gap: 12 }}>
            <Pressable accessibilityLabel="Toggle aim guide" onPress={() => send(toggle)}>
              <Ionicons name="eye" size={24} color={state?.guideOn === false ? 'rgba(255,255,255,0.35)' : '#fff'} />
            </Pressable>
            <SpinControl spin={state?.spin ?? { x: 0, y: 0 }} disabled={!canShoot} onChange={(v) => send({ type: 'spin', ...v })} />
            <FineAim disabled={!canShoot} onUp={() => send({ type: 'nudge', delta: -0.0045 })} onDown={() => send({ type: 'nudge', delta: 0.0045 })} />
          </View>
        </View>
      </View>
      {state?.winner && (
        <GameOverlay won={state.winner === 'player'} botName={name} detail={state.detail} onRestart={restart} onExit={exit} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.stage },
  row: { flex: 1, flexDirection: 'row' },
  side: { width: 50, alignItems: 'center', justifyContent: 'flex-end', paddingVertical: 12 },
  right: { justifyContent: 'space-between' },
  table: { flex: 1 },
  banner: { position: 'absolute', top: 4, alignSelf: 'center', maxWidth: '94%', borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6, backgroundColor: 'rgba(0,0,0,0.75)' },
  bad: { backgroundColor: 'rgba(220,38,38,0.9)' },
  good: { backgroundColor: 'rgba(5,150,105,0.9)' },
  title: { color: '#fff', fontWeight: '800', fontSize: 13, textAlign: 'center' },
  detail: { color: 'rgba(255,255,255,0.85)', fontSize: 10, textAlign: 'center' },
});
