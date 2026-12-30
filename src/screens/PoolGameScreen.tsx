import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { consumePendingSurveyResult } from '../services/surveySessionResult';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import BallTracker from '../components/game/BallTracker';
import FineAim from '../components/game/FineAim';
import GameOverlay from '../components/game/GameOverlay';
import GameWebView, { GameWebViewHandle } from '../components/game/GameWebView';
import PowerMeter from '../components/game/PowerMeter';
import SpinControl from '../components/game/SpinControl';
import TopBar from '../components/game/TopBar';
import LevelCompletePopup from '../components/popups/LevelCompletePopup';
import { colors } from '../constants/theme';
import { useProgress } from '../context/ProgressContext';
import type { EngineState, EngineToNative, NativeToEngine } from '../game/bridge';
import { OPPONENTS, opponentId, opponentNumber } from '../game/opponents';
import { starsFor } from '../game/starRules';
import { useGameFlow } from '../hooks/useGameFlow';
import PausePopup from '../components/popups/PausePopup';
import { getSoundEnabled, setSoundEnabled } from '../services/storage';
import RewardChoicePopup from '../components/popups/RewardChoicePopup';
import { preloadRewardedAd, showRewardedAd } from '../services/rewardedAd';

export default function PoolGameScreen({ opponentId: startId }: { opponentId: string }) {
  const web = useRef<GameWebViewHandle>(null);
  const nonce = useRef(0);
  const [state, setState] = useState<EngineState | null>(null);
  const [power, setPower] = useState(0);
  const [rewardDone, setRewardDone] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [engineKey, setEngineKey] = useState(0);
  const focused = useIsFocused();
  const [appState, setAppState] = useState(AppState.currentState);
  const suspended = !focused || appState !== 'active';
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOnState] = useState(true);
  const { unlock, unlockedLevel } = useProgress();
  const [adBusy, setAdBusy] = useState(false);

  useEffect(() => {
    getSoundEnabled().then(setSoundOnState).catch(() => {});
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      setAppState(next);
      if (next !== 'active') setPower(0);
    });
    return () => subscription.remove();
  }, []);

  const send = useCallback((m: NativeToEngine) => web.current?.send(m), []);

  // Called by the flow whenever a match begins: tells the engine which opponent to play.
  const onBegin = useCallback(
    (levelNo: number) => {
      nonce.current += 1;
      send({ type: 'start', level: opponentId(levelNo), nonce: nonce.current });
    },
    [send]
  );

  // Returning from the survey: grant the reward only if the survey was completed.
  useFocusEffect(
    useCallback(() => {
      setPower(0);
      let alive = true;
      consumePendingSurveyResult('level_complete').then((result) => {
        if (alive && result?.fulfilled) setRewardDone(true);
      });
      return () => {
        alive = false;
      };
    }, [])
  );

  const flow = useGameFlow(opponentNumber(startId), { highestLevel: unlockedLevel, onBegin });

  // Avoid running the rewarded-ad renderer while the pool table is animating.
  useEffect(() => {
    if (flow.phase === 'levelComplete') preloadRewardedAd();
  }, [flow.phase]);

  const { retry, complete, fail } = flow;
  const onMessage = useCallback((m: EngineToNative) => {
    switch (m.type) {
      case 'ready':
        // Also used after a WebView failure: restart the current level, not the first one.
        retry();
        break;
      case 'state':
        setState(m.state);
        break;
      case 'levelComplete':
        complete({ shots: m.shots, fouls: m.fouls, stars: starsFor(m.botRemaining), score: 1 });
        unlock(Math.min(opponentNumber(m.level) + 1, OPPONENTS.length));
        break;
      case 'gameOver':
        fail();
        break;
    }
  }, [retry, complete, fail, unlock]);

  const onEngineError = useCallback((message: string) => {
    setFailure(message);
    setState(null);
    setPower(0);
    setPaused(false);
  }, []);

  const name = OPPONENTS[flow.level - 1]?.name ?? 'Opponent';
  const canShoot = !failure && !suspended && state?.turn === 'player' && state.phase === 'aim' && !state.ballInHand && !paused;

  const restart = () => {
    setRewardDone(false);
    setPower(0);
    setPaused(false);
    if (failure) {
      setState(null);
      flow.setPhase('loading');
      setFailure(null);
      setEngineKey((key) => key + 1);
      return;
    }
    send({ type: 'restart' });
  };

  const exit = () => router.replace('/home');

  const onNext = async () => {
    setRewardDone(false);
    if ((await flow.next()) === 'finished') router.replace('/home');
  };

  const watchAd = async () => {
    setAdBusy(true);
    const earned = await showRewardedAd();
    setAdBusy(false);
    if (earned) setRewardDone(true);
  };

  const pauseGame = () => {
    if (failure || flow.phase !== 'playing' || paused) return;
    setPower(0);
    send({ type: 'pause' });
    setPaused(true);
  };

  const resumeGame = () => {
    send({ type: 'resume' });
    setPaused(false);
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOnState(next);
    setSoundEnabled(next).catch(() => {});
  };

  const showReward = !failure && flow.phase === 'levelComplete' && !!flow.lastResult?.showSurvey && !rewardDone;
  const showComplete =
    !failure && flow.phase === 'levelComplete' && !!flow.lastResult && (!flow.lastResult.showSurvey || rewardDone);

  return (
    <SafeAreaView style={styles.screen}>
      <TopBar
        botName={name}
        turn={state?.turn}
        clock={state?.clock ?? 0}
        clockMax={state?.clockMax ?? 30}
        onRestart={restart}
        onExit={exit}
        onPause={pauseGame}
      />

      <View style={styles.row}>
        <View style={styles.side}>
          <PowerMeter
            value={canShoot ? power : 0}
            disabled={!canShoot}
            onChange={(v) => {
              setPower(v);
              send({ type: 'power', value: v });
            }}
            onRelease={(cancelled) => {
              setPower(0);
              send({ type: 'release', cancelled });
            }}
          />
        </View>

        <View style={styles.table}>
          {failure ? (
            <View style={styles.recovery}>
              <Text style={styles.title}>Game renderer stopped</Text>
              <Text style={styles.detail}>Restart the match or return to the lobby.</Text>
              <Pressable style={styles.recoveryButton} onPress={restart}>
                <Text style={styles.title}>Restart match</Text>
              </Pressable>
              <Pressable style={styles.recoveryButton} onPress={exit}>
                <Text style={styles.title}>Back to lobby</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <GameWebView
                key={engineKey}
                ref={web}
                onMessage={onMessage}
                onError={onEngineError}
                suspended={suspended}
                monitor={!paused && (flow.phase === 'loading' || flow.phase === 'playing')}
              />
              <View
                pointerEvents="none"
                style={[styles.banner, state?.tone === 'bad' && styles.bad, state?.tone === 'good' && styles.good]}
              >
                <Text style={styles.title}>{state?.message ?? 'Loading…'}</Text>
                <Text style={styles.detail}>
                  {state?.ballInHand && state.turn === 'player' ? 'Drag the white ball, then tap it to lock' : state?.detail}
                </Text>
              </View>
            </>
          )}
        </View>

        <View style={[styles.side, styles.right]}>
          {state ? (
            <BallTracker groups={state.groups} playerBalls={state.playerBalls} botBalls={state.botBalls} />
          ) : (
            <View />
          )}
          <View style={styles.tools}>
            <Pressable accessibilityLabel="Toggle aim guide" disabled={!!failure || suspended || paused} onPress={() => send({ type: 'guide' })}>
              <Ionicons name="eye" size={24} color={state?.guideOn === false ? 'rgba(255,255,255,0.35)' : '#fff'} />
            </Pressable>
            <SpinControl
              spin={state?.spin ?? { x: 0, y: 0 }}
              disabled={!canShoot}
              onChange={(v) => send({ type: 'spin', x: v.x, y: v.y })}
            />
            <FineAim disabled={!canShoot} onNudge={(delta) => send({ type: 'nudge', delta })} />
          </View>
        </View>
      </View>

      {showReward && (
        <RewardChoicePopup visible busy={adBusy} onSurvey={() => router.push({ pathname: '/survey-session', params: { source: 'level_complete', levelId: String(flow.level) }, })} onAd={watchAd} />)}
      {showComplete && flow.lastResult && (
        <LevelCompletePopup result={flow.lastResult} syncing={flow.syncing} onNext={onNext} onHome={exit} />
      )}

      {!failure && flow.phase === 'gameOver' && (
        <GameOverlay won={false} botName={name} detail={state?.detail ?? ''} onRestart={flow.retry} onExit={exit} />
      )}

      <PausePopup
        visible={paused}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onResume={resumeGame}
        onHome={exit}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.stage },
  row: { flex: 1, flexDirection: 'row' },
  side: { width: 50, alignItems: 'center', justifyContent: 'flex-end', paddingVertical: 12 },
  right: { justifyContent: 'space-between' },
  tools: { alignItems: 'center', gap: 12 },
  table: { flex: 1 },
  recovery: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 12, gap: 12 },
  recoveryButton: { alignSelf: 'stretch', borderRadius: 8, padding: 12, backgroundColor: 'rgba(255,255,255,0.15)' },
  banner: {
    position: 'absolute', top: 4, alignSelf: 'center', maxWidth: '94%', borderRadius: 16,
    paddingHorizontal: 16, paddingVertical: 6, backgroundColor: 'rgba(0,0,0,0.75)',
  },
  bad: { backgroundColor: 'rgba(220,38,38,0.9)' },
  good: { backgroundColor: 'rgba(5,150,105,0.9)' },
  title: { color: '#fff', fontWeight: '800', fontSize: 13, textAlign: 'center' },
  detail: { color: 'rgba(255,255,255,0.85)', fontSize: 10, textAlign: 'center' },
});