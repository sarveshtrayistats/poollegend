import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, FlatList, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import WebView, { WebViewNavigation } from 'react-native-webview';
import ExitSurveyModal from '../components/popups/ExitSurveyModal';
import { GAME_PLATFORM } from '../constants/game';
import { lockPortrait } from '../services/orientation';
import { createParticipant, getSurveyFromTS, SurveyListItem, updateParticipant } from '../services/surveyApi';
import { publishSurveySessionResult } from '../services/surveySessionResult';
import { storage } from '../services/storage';

// Must match the return URL configured in the survey provider.
const RETURN_URL_MARKER = 'yourapp.com/survey-return';

const NAVY = '#14206B';
const CREAM = '#FFF6DF';
const GOLD = '#FFC83D';

type ScreenState = 'list' | 'webview' | 'result';
type ResultInfo = { ok: boolean; message: string; coins?: string };

const SOURCE_CONTENT: Record<string, { title: string; subtitle: string }> = {
  level_complete: { title: 'Earn Bonus Coins!', subtitle: 'Complete a quick survey to unlock your bonus coins.' },
  login: { title: 'Earn Extra Coins!', subtitle: 'Complete a survey and discover more rewards.' },
  retry: { title: 'Ready for Another Try?', subtitle: 'Explore surveys before returning to your match.' },
  arena: { title: 'Pool Pro Rewards', subtitle: 'Choose a survey and earn rewards.' },
};

function parseQuery(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const query = url.split('?')[1]?.split('#')[0] ?? '';
  query.split('&').forEach((part) => {
    const [key, ...rest] = part.split('=');
    if (key) out[decodeURIComponent(key)] = decodeURIComponent(rest.join('='));
  });
  return out;
}

function IconButton({ name, onPress, label }: { name: 'arrow-back' | 'close'; onPress: () => void; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={label} hitSlop={8} style={styles.iconBtn}>
      <Ionicons name={name} size={22} color={NAVY} />
    </Pressable>
  );
}

function GreenButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.greenBtn, pressed && styles.pressed]}>
      <Text style={styles.greenBtnText}>{label}</Text>
    </Pressable>
  );
}

function SurveyRow({ item, onPress, disabled }: { item: SurveyListItem; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable disabled={disabled} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.rowIcon}>
        <MaterialCommunityIcons name="clipboard-text-outline" size={24} color="#FFFFFF" />
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.rowTitle} numberOfLines={2}>{item.title || 'General Survey'}</Text>
        <Text style={styles.rowMeta}>{item.LOI != null ? `${item.LOI} min` : 'Quick'}{item.category ? `  •  ${item.category}` : ''}</Text>
      </View>
      <View style={styles.rewardBox}>
        <Text style={styles.rewardValue}>{item.CPI}</Text>
        <Text style={styles.rewardLabel}>REWARD</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#4A5275" />
    </Pressable>
  );
}

export default function SurveySessionScreen() {
  const insets = useSafeAreaInsets();
  const { source: rawSource, levelId: rawLevel } = useLocalSearchParams<{ source?: string; levelId?: string }>();
  const source = String(rawSource ?? 'arena');
  const levelId = rawLevel ? String(rawLevel) : null;
  const content = SOURCE_CONTENT[source] ?? SOURCE_CONTENT.arena;

  const [screen, setScreen] = useState<ScreenState>('list');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [surveys, setSurveys] = useState<SurveyListItem[]>([]);
  const [activePid, setActivePid] = useState<string | null>(null);
  const [activeSurvey, setActiveSurvey] = useState<SurveyListItem | null>(null);
  const [webviewUrl, setWebviewUrl] = useState<string | null>(null);
  const [resultInfo, setResultInfo] = useState<ResultInfo | null>(null);
  const [showExit, setShowExit] = useState(false);

  // Refs are read by the back button and the return handler, which are set up once.
  const resultRef = useRef<ResultInfo | null>(null);
  const attemptedRef = useRef(false);
  const handledReturnRef = useRef(false);

  const setResult = (info: ResultInfo) => {
    resultRef.current = info;
    setResultInfo(info);
  };
  const setResult_ = setResultInfo;

  const loadSurveys = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const userId = await storage.getUserId();
      setSurveys(await getSurveyFromTS(userId ?? undefined));
    } catch (err: any) {
      setErrorMsg(err?.message ?? 'Surveys could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSurveys();
  }, [loadSurveys]);

  // Publishes the outcome, so the game can grant the reward only if the survey was completed.
  const leave = () => {
    const info = resultRef.current;
    publishSurveySessionResult({
      source,
      levelId,
      fulfilled: attemptedRef.current && info?.ok === true,
      ok: info?.ok,
      coins: info?.coins,
      message: info?.message,
      timestamp: Date.now(),
    });
    router.back();
  };

  // The survey is shown in portrait.
  useFocusEffect(useCallback(() => { lockPortrait(); }, []));

  // Android back: close the WebView first (with confirmation), then leave the survey.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'webview') {
        setShowExit(true);
        return true;
      }
      leave();
      return true;
    });
    return () => sub.remove();
  }, [screen]);

  const handlePick = async (survey: SurveyListItem) => {
    if (loading) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const uid = await storage.getUserId();
      if (!uid) {
        setErrorMsg('Your session could not be found. Please log in again.');
        return;
      }
      const participant = await createParticipant({
        uid,
        visitorId: null,
        type: 1,
        landing_url: survey.LiveURL,
        cpi: survey.CPI,
        surveyId: survey.id,
        loi: survey.LOI,
        platform: GAME_PLATFORM,
      });
      if (!participant?.participant_id) throw new Error('Could not create a survey session. Please try again.');

      handledReturnRef.current = false;
      attemptedRef.current = true;
      resultRef.current = null;
      setResultInfo(null);
      setActivePid(participant.participant_id);
      setActiveSurvey(survey);
      setWebviewUrl(participant.landing_url);
      setScreen('webview');
    } catch (err: any) {
      setErrorMsg(err?.message ?? 'The survey could not be started. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const failWith = (message: string) => {
    setResult({ ok: false, message });
    setWebviewUrl(null);
    setScreen('result');
  };

  const handleNavigation = async (nav: WebViewNavigation) => {
    if (handledReturnRef.current || !nav.url.includes(RETURN_URL_MARKER)) return;
    handledReturnRef.current = true;

    const query = parseQuery(nav.url);
    const status = query.status ?? query.participant_status ?? '1';
    if (!activePid) return failWith('The survey participant could not be identified.');

    try {
      const response = await updateParticipant({
        pid: activePid,
        participant_status: status,
        return_url: nav.url,
        sid: query.sid ?? activeSurvey?.id,
      });
      const completed = Number(status) === 1;
      setResult({
        ok: completed,
        message: response?.message ?? (completed ? 'Your survey response was received.' : 'The survey was not completed.'),
        coins: response?.survey_cpi,
      });
    } catch (err: any) {
      setResult({ ok: false, message: err?.message ?? 'We could not verify your survey result.' });
    } finally {
      setWebviewUrl(null);
      setScreen('result');
    }
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#0B1E5C', '#06123C', '#030A26']} style={StyleSheet.absoluteFill} />

      {screen === 'list' && (
        <SafeAreaView style={{ flex: 1 }}>
          <View style={styles.header}>
            <IconButton name="arrow-back" label="Go back" onPress={leave} />
            <Text style={styles.headerTitle}>Surveys</Text>
            <View style={{ width: 42 }} />
          </View>

          <FlatList
            data={surveys}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={
              <View style={styles.hero}>
                <Text style={styles.heroTitle}>{content.title}</Text>
                <Text style={styles.heroSub}>{content.subtitle}</Text>
                {errorMsg && surveys.length > 0 ? <Text style={styles.inlineError}>{errorMsg}</Text> : null}
              </View>
            }
            renderItem={({ item }) => (
              <SurveyRow item={item} disabled={loading} onPress={() => void handlePick(item)} />
            )}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            ListEmptyComponent={
              <View style={styles.card}>
                {loading ? (
                  <>
                    <ActivityIndicator size="large" color="#2D6DF3" />
                    <Text style={styles.stateTitle}>Finding surveys...</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.stateTitle}>{errorMsg ? 'Something went wrong' : 'No surveys available'}</Text>
                    <Text style={styles.stateMsg}>
                      {errorMsg ?? 'There are no surveys right now. Come back later for new rewards.'}
                    </Text>
                    <GreenButton label="Refresh surveys" onPress={() => void loadSurveys()} />
                  </>
                )}
              </View>
            }
          />
          {loading && surveys.length > 0 && (
            <View style={styles.loadingBar}>
              <ActivityIndicator size="small" color={GOLD} />
              <Text style={styles.loadingText}>Processing...</Text>
            </View>
          )}
        </SafeAreaView>
      )}

      {screen === 'result' && resultInfo && (
        <SafeAreaView style={styles.resultWrap}>
          <View style={[styles.resultIcon, { backgroundColor: resultInfo.ok ? '#16A34A' : '#E11D35' }]}>
            <Ionicons name={resultInfo.ok ? 'checkmark' : 'close'} size={56} color="#FFFFFF" />
          </View>
          <Text style={styles.resultTitle}>{resultInfo.ok ? 'Well Done!' : 'Survey Not Completed'}</Text>
          <Text style={styles.resultMsg}>{resultInfo.message}</Text>
          {resultInfo.ok && resultInfo.coins ? (
            <View style={styles.coinsPill}>
              <MaterialCommunityIcons name="circle-multiple" size={24} color="#E59B0B" />
              <Text style={styles.coinsText}>{resultInfo.coins} reward coins</Text>
            </View>
          ) : null}
          <View style={{ alignSelf: 'stretch', marginTop: 24 }}>
            <GreenButton label="Back to game" onPress={leave} />
          </View>
        </SafeAreaView>
      )}

      {screen === 'webview' && (
        <View style={styles.webviewScreen}>
          <View style={[styles.webviewHeader, { paddingTop: insets.top + 10 }]}>
            <IconButton name="close" label="Close survey" onPress={() => setShowExit(true)} />
            <Text style={styles.webviewTitle} numberOfLines={1}>
              {activeSurvey?.title ?? 'Survey'}
            </Text>
            <View style={{ width: 42 }} />
          </View>

          {webviewUrl ? (
            <WebView
              source={{ uri: webviewUrl }}
              onNavigationStateChange={handleNavigation}
              startInLoadingState
              javaScriptEnabled
              domStorageEnabled
              sharedCookiesEnabled
              thirdPartyCookiesEnabled
              mixedContentMode="always"
              allowsInlineMediaPlayback
              setSupportMultipleWindows={false}
              userAgent="Mozilla/5.0 (Linux; Android 13; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36"
              renderLoading={() => (
                <View style={styles.webviewLoading}>
                  <ActivityIndicator size="large" color={GOLD} />
                  <Text style={styles.webviewLoadingText}>Loading your survey...</Text>
                </View>
              )}
              onError={(e) => failWith(e.nativeEvent.description || 'The survey could not be loaded.')}
              onHttpError={(e) => {
                if (e.nativeEvent.statusCode >= 400) {
                  failWith(`Survey server error (${e.nativeEvent.statusCode}). Please try again later.`);
                }
              }}
              style={{ flex: 1, backgroundColor: '#FFFFFF' }}
            />
          ) : (
            <View style={styles.webviewLoading}>
              <ActivityIndicator size="large" color={GOLD} />
            </View>
          )}
        </View>
      )}

      <ExitSurveyModal
        visible={showExit}
        onStay={() => setShowExit(false)}
        onExit={() => {
          setShowExit(false);
          setWebviewUrl(null);
          setScreen('list');
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#030A26' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 8 },
  headerTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  iconBtn: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16, paddingBottom: 40 },
  hero: { backgroundColor: CREAM, borderRadius: 26, padding: 18, marginBottom: 14, alignItems: 'center', gap: 6 },
  heroTitle: { color: NAVY, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  heroSub: { color: '#4F5878', fontSize: 13, lineHeight: 19, textAlign: 'center', fontWeight: '600' },
  inlineError: { color: '#B91C1C', fontWeight: '700', textAlign: 'center', marginTop: 6 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 20,
    backgroundColor: CREAM, borderWidth: 1, borderColor: '#F3D9A6',
  },
  rowIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: '#2D6DF3', alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: NAVY, fontSize: 15, fontWeight: '900' },
  rowMeta: { color: '#6B7390', fontSize: 12, fontWeight: '700' },
  rewardBox: { alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, backgroundColor: '#FFEBB3' },
  rewardValue: { color: NAVY, fontSize: 17, fontWeight: '900' },
  rewardLabel: { color: '#4F5878', fontSize: 9, fontWeight: '900' },
  card: { backgroundColor: CREAM, borderRadius: 26, padding: 24, alignItems: 'center', gap: 10 },
  stateTitle: { color: NAVY, fontSize: 18, fontWeight: '900', textAlign: 'center' },
  stateMsg: { color: '#4F5878', fontSize: 13, lineHeight: 19, textAlign: 'center', fontWeight: '600' },
  greenBtn: {
    height: 52, borderRadius: 26, backgroundColor: '#22C73F', alignItems: 'center', justifyContent: 'center',
    alignSelf: 'stretch', marginTop: 12, paddingHorizontal: 20,
  },
  greenBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  pressed: { opacity: 0.85 },
  loadingBar: {
    position: 'absolute', left: 18, right: 18, bottom: 18, borderRadius: 16, padding: 12,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9,
    backgroundColor: '#0B2A78', borderWidth: 2, borderColor: '#2A5BD6',
  },
  loadingText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  resultWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  resultIcon: { width: 110, height: 110, borderRadius: 55, alignItems: 'center', justifyContent: 'center' },
  resultTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', marginTop: 22, textAlign: 'center' },
  resultMsg: { color: '#D2DEFF', fontSize: 14, lineHeight: 21, textAlign: 'center', marginTop: 10, fontWeight: '600' },
  coinsPill: {
    flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18, paddingHorizontal: 18, paddingVertical: 10,
    borderRadius: 18, backgroundColor: '#FFEBB3', borderWidth: 2, borderColor: '#F0C24B',
  },
  coinsText: { color: NAVY, fontSize: 16, fontWeight: '900' },
  webviewScreen: { ...StyleSheet.absoluteFill, backgroundColor: '#071A4A', zIndex: 10 },
  webviewHeader: {
    minHeight: 64, paddingHorizontal: 14, paddingBottom: 10, backgroundColor: '#0B2566',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10,
  },
  webviewTitle: { flex: 1, color: '#FFFFFF', fontSize: 15, fontWeight: '900', textAlign: 'center' },
  webviewLoading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', backgroundColor: '#071A4A', gap: 12 },
  webviewLoadingText: { color: '#C9D9FF', fontSize: 13, fontWeight: '700' },
});