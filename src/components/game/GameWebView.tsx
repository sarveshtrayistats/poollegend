import { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import WebView, { WebViewMessageEvent } from 'react-native-webview';
import type { EngineToNative, NativeToEngine } from '../../game/bridge';
import { POOL_ENGINE_HTML } from '../../game/poolEngine';

// Created once at module load, so the WebView never sees a new source object on re-render.
const ENGINE_SOURCE = { html: POOL_ENGINE_HTML };

export type GameWebViewHandle = { send: (m: NativeToEngine) => void };

type Props = {
  onMessage: (m: EngineToNative) => void;
  onError: () => void;
};

const GameWebView = forwardRef<GameWebViewHandle, Props>(function GameWebView({ onMessage, onError }, ref) {
  const webRef = useRef<WebView<object>>(null);

  useImperativeHandle(
    ref,
    () => ({
      send: (m) => webRef.current?.postMessage(JSON.stringify(m)),
    }),
    []
  );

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
        style={{ backgroundColor: 'transparent' }}
        onMessage={(e: WebViewMessageEvent) => {
          try {
            onMessage(JSON.parse(e.nativeEvent.data));
          } catch {
            // ignore malformed messages
          }
        }}
        onError={onError}
        onHttpError={onError}
      />
    </View>
  );
});

export default GameWebView;