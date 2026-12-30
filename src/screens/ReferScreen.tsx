import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View,
} from 'react-native';
import { buildReferralLink } from '../context/referral';
import { getErrorMessage, getReferData, ReferData, ReferHistoryRaw } from '../services/api';
import { storage } from '../services/storage';

const NAVY = '#1A2B56';
const MUTED = '#64748B';

const STATS: { key: 'totalRefer' | 'totalReferActive' | 'totalReferCoins' | 'totalReferBonus'; label: string; icon: keyof typeof Ionicons.glyphMap; color: string }[] = [
  { key: 'totalRefer', label: 'Total Referrals', icon: 'people', color: '#7C3AED' },
  { key: 'totalReferActive', label: 'Active Referrals', icon: 'checkmark-circle', color: '#16A34A' },
  { key: 'totalReferCoins', label: 'Coins Earned', icon: 'wallet', color: '#F59E0B' },
  { key: 'totalReferBonus', label: 'Bonus Earned', icon: 'gift', color: '#E63E7A' },
];

const STEPS = [
  'Share your link with friends.',
  'They install the game and sign up with your link.',
  'Once they start playing, you both get bonus coins.',
];

type Row = { id: string; friend: string; joined: string; active: boolean; coins: number };

// History rows come back with different field names, so map them to what the screen shows.
const normalize = (list: ReferHistoryRaw[] = []): Row[] =>
  list.map((item, i) => ({
    id: String(item.id ?? i),
    friend: item.refer_name ?? item.name ?? 'Friend',
    joined: item.timeAgo ?? item.joined ?? '',
    active: item.referActive ?? String(item.status ?? '').toLowerCase() === 'active',
    coins: Number(item.coins ?? item.earnings ?? 0),
  }));

export default function ReferScreen() {
  const [userId, setUserId] = useState<string | null>(null);
  const [data, setData] = useState<ReferData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const link = buildReferralLink(userId);
  const rows = normalize(data?.getReferHistory ?? []);

  const load = useCallback(async () => {
    setError('');
    try {
      const id = await storage.getUserId();
      setUserId(id);
      if (!id) {
        setError('Please log in again to see your referral details.');
        return;
      }
      setData(await getReferData(String(id)));
    } catch (err: any) {
      setError(getErrorMessage(err, 'Could not load referral details. Please try again.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copy = async () => {
    await Clipboard.setStringAsync(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const invite = async () => {
    try {
      await Share.share({ message: `Join me on Pool Pro Master and earn coins! ${link}` });
    } catch {}
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={NAVY} />
        </Pressable>
        <View style={styles.titlePill}>
          <Text style={styles.headerTitle}>Refer & Earn</Text>
        </View>
        <View style={styles.spacer} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#FFC21A" />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load();
              }}
              colors={['#FFC21A']}
            />
          }
        >
          {!!error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <View style={styles.statsGrid}>
            {STATS.map((s) => (
              <View key={s.key} style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: s.color }]}>
                  <Ionicons name={s.icon} size={18} color="#fff" />
                </View>
                <Text style={styles.statValue}>{Number(data?.[s.key] ?? 0)}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your referral link</Text>
            <Text style={styles.cardDesc}>Share your link with friends. You both earn bonus coins when they sign up and start playing.</Text>
            <View style={styles.linkBox}>
              <Text style={styles.linkText} numberOfLines={2} ellipsizeMode="middle" selectable>
                {link}
              </Text>
              <Pressable style={[styles.copyBtn, copied && styles.copyBtnDone]} onPress={copy}>
                <Ionicons name={copied ? 'checkmark' : 'copy-outline'} size={18} color={copied ? '#fff' : NAVY} />
              </Pressable>
            </View>
          </View>

          <Pressable onPress={invite} style={({ pressed }) => [pressed && styles.pressed]}>
            <LinearGradient colors={['#9BEA4B', '#3DB81E']} style={styles.inviteBtn}>
              <Ionicons name="share-social" size={22} color="#fff" />
              <Text style={styles.inviteText}>INVITE FRIENDS</Text>
            </LinearGradient>
          </Pressable>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>How referrals work</Text>
            {STEPS.map((text, i) => (
              <View key={text} style={styles.stepRow}>
                <View style={styles.stepNum}>
                  <Text style={styles.stepNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.stepText}>{text}</Text>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Your referrals{rows.length ? ` (${rows.length})` : ''}</Text>
            {rows.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="people" size={36} color="#94A3B8" />
                <Text style={styles.emptyTitle}>No referrals yet</Text>
                <Text style={styles.emptyDesc}>Share your link to start earning bonus coins.</Text>
              </View>
            ) : (
              <ScrollView style={styles.listScroll} nestedScrollEnabled showsVerticalScrollIndicator>
                {rows.map((r, i) => (
                  <View key={r.id} style={[styles.row, i < rows.length - 1 && styles.rowDivider]}>
                    <View style={styles.avatar}>
                      <Text style={styles.avatarText}>{r.friend.charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.friendName} numberOfLines={1}>{r.friend}</Text>
                      <Text style={styles.joined} numberOfLines={1}>{r.joined}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <View style={[styles.chip, { backgroundColor: r.active ? '#DDF7E7' : '#FDE3E6' }]}>
                        <Text style={[styles.chipText, { color: r.active ? '#16A34A' : '#E5384B' }]}>
                          {r.active ? 'Active' : 'Inactive'}
                        </Text>
                      </View>
                      <Text style={styles.earn}>+{r.coins}</Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#E0F2FE' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 48 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  titlePill: { backgroundColor: '#FFFFFF', paddingHorizontal: 22, paddingVertical: 8, borderRadius: 22 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: NAVY },
  spacer: { width: 42 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, gap: 14, paddingBottom: 40 },
  errorBox: { backgroundColor: '#FDECEA', borderRadius: 14, padding: 12, borderWidth: 1, borderColor: '#F5B5AE' },
  errorText: { color: '#D32F2F', fontWeight: '700', textAlign: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  statCard: {
    width: '48%', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14,
    shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  statIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  statValue: { fontSize: 22, fontWeight: '900', color: NAVY },
  statLabel: { fontSize: 12, fontWeight: '700', color: MUTED, marginTop: 2 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 16 },
  cardTitle: { fontSize: 16, fontWeight: '900', color: NAVY, marginBottom: 6 },
  cardDesc: { fontSize: 13, color: MUTED, fontWeight: '600', lineHeight: 19, marginBottom: 12 },
  linkBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#F1F5F9',
    borderRadius: 14, paddingLeft: 12, paddingRight: 6, paddingVertical: 6,
  },
  linkText: { flex: 1, fontSize: 12, color: NAVY, fontWeight: '600' },
  copyBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: '#FFFFFF', alignItems: 'center',
    justifyContent: 'center', borderWidth: 1, borderColor: '#E2E8F0',
  },
  copyBtnDone: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  inviteBtn: { height: 56, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  inviteText: { color: '#fff', fontWeight: '900', fontSize: 17, letterSpacing: 1 },
  pressed: { opacity: 0.85 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#5BA8FF', alignItems: 'center', justifyContent: 'center' },
  stepNumText: { color: '#fff', fontWeight: '900' },
  stepText: { flex: 1, fontSize: 13, color: NAVY, fontWeight: '600' },
  empty: { alignItems: 'center', paddingVertical: 18, gap: 6 },
  emptyTitle: { fontSize: 15, fontWeight: '900', color: NAVY, marginTop: 4 },
  emptyDesc: { fontSize: 12, color: MUTED, fontWeight: '600', textAlign: 'center' },
  listScroll: { maxHeight: 260 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#5BA8FF', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontWeight: '900', fontSize: 16 },
  friendName: { fontSize: 14, fontWeight: '800', color: NAVY },
  joined: { fontSize: 12, color: MUTED, fontWeight: '600', marginTop: 2 },
  chip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  chipText: { fontSize: 11, fontWeight: '800' },
  earn: { fontSize: 13, fontWeight: '900', color: '#D97706' },
});