import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import type { EngineToNative, NativeToEngine } from '../../game/bridge';
import { POOL_ENGINE_HTML } from '../../game/poolEngine';

// Keep the document stable across React renders (e.g. while dragging the cue).
const ENGINE_SOURCE = { html: POOL_ENGINE_HTML };
const INPUT_INTERVAL_MS = 33;
const HEARTBEAT_TIMEOUT_MS = 20000;

export type GameWebViewHandle = { send: (m: NativeToEngine) => void };

type Props = {
  onMessage: (m: EngineToNative) => void;
  onError: (message: string) => void;
  suspended: boolean;
  monitor: boolean;
};

type ContinuousInput = Extract<NativeToEngine, { type: 'power' | 'spin' }>;

const GameWebView = memo(forwardRef<GameWebViewHandle, Props>(function GameWebView({
  onMessage, onError, suspended, monitor,
}, ref) {
  const webRef = useRef<WebView<object>>(null);
  const ready = useRef(false);
  const failed = useRef(false);
  const rendererHidden = useRef(false);
  const lastMessage = useRef(Date.now());
  const queue = useRef<Partial<Record<ContinuousInput['type'], ContinuousInput>>>({});
  const inputTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearInputs = useCallback(() => {
    if (inputTimer.current !== null) clearTimeout(inputTimer.current);
    inputTimer.current = null;
    queue.current = {};
  }, []);

  const post = useCallback((m: NativeToEngine) => {
    if (ready.current && !failed.current) webRef.current?.postMessage(JSON.stringify(m));
  }, []);

  const flush = useCallback(() => {
    const inputs = Object.values(queue.current);
    clearInputs();
    for (const input of inputs) if (input) post(input);
  }, [clearInputs, post]);

  const send = useCallback((m: NativeToEngine) => {
    if (!ready.current || failed.current) return;
    if (m.type === 'power' || m.type === 'spin') {
      // Keep only the newest drag value instead of flooding the Android bridge.
      queue.current[m.type] = m;
      if (inputTimer.current === null) inputTimer.current = setTimeout(flush, INPUT_INTERVAL_MS);
      return;
    }
    if (m.type === 'start' || m.type === 'restart' || m.type === 'pause' || m.type === 'suspend') {
      clearInputs();
    } else {
      // In particular, release must use the final drag power, not a stale value.
      flush();
    }
    post(m);
  }, [clearInputs, flush, post]);

  useImperativeHandle(ref, () => ({ send }), [send]);
  useEffect(() => clearInputs, [clearInputs]);

  const fail = useCallback((message: string) => {
    if (failed.current) return;
    failed.current = true;
    clearInputs();
    console.warn('[PoolEngine] ' + message);
    onError(message);
  }, [clearInputs, onError]);

  useEffect(() => {
    send({ type: 'suspend', value: suspended });
  }, [send, suspended]);

  // Detect a hung renderer when the RN thread is still responsive. Do not
  // monitor while paused, navigating away, or in the background.
  useEffect(() => {
    if (!monitor || suspended) return;
    lastMessage.current = Date.now();
    const id = setInterval(() => {
      if (!rendererHidden.current && Date.now() - lastMessage.current >= HEARTBEAT_TIMEOUT_MS) {
        fail('Game renderer stopped responding for 20 seconds');
      }
    }, 2000);
    return () => clearInterval(id);
  }, [monitor, suspended, fail]);

  const receive = useCallback((e: WebViewMessageEvent) => {
    if (failed.current) return;
    let m: EngineToNative;
    try {
      m = JSON.parse(e.nativeEvent.data);
    } catch {
      return; // Ignore malformed JSON, not errors in the screen's own handler.
    }
    if (!m || typeof m.type !== 'string') return;
    lastMessage.current = Date.now();
    if (m.type === 'heartbeat') return;
    if (m.type === 'visibility') {
      rendererHidden.current = m.hidden;
      return;
    }
    if (m.type === 'diagnostic') {
      console.warn('[PoolEngine] ' + m.message);
      return;
    }
    if (m.type === 'error') {
      if (m.fatal) fail(m.message);
      else console.warn('[PoolEngine] ' + m.message);
      return;
    }
    if (m.type === 'ready') {
      if (ready.current) return;
      ready.current = true;
      send({ type: 'suspend', value: suspended });
    }
    onMessage(m);
  }, [fail, onMessage, send, suspended]);

  return (
    <View style={StyleSheet.absoluteFill}>
      <WebView<object>
        ref={webRef}
        source={ENGINE_SOURCE}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        style={styles.web}
        onMessage={receive}
        onError={(e) => fail('WebView: ' + e.nativeEvent.description)}
        onHttpError={(e) => fail('WebView HTTP ' + e.nativeEvent.statusCode)}
        onRenderProcessGone={(e) => fail('Android WebView renderer exited (didCrash=' + e.nativeEvent.didCrash + ')')}
        onContentProcessDidTerminate={() => fail('WebView content process terminated')}
      />
    </View>
  );
}));

const styles = StyleSheet.create({ web: { backgroundColor: 'transparent' } });
export default GameWebView;
