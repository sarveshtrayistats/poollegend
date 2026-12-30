import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { getTransactionHistory } from '../services/api';

const NAVY = '#1A2B56';

type Tx = {
  id?: number | string;
  type?: string;
  description?: string;
  gameName?: string;
  coins?: number | string;
  createdAt: string;
};

// Works out the category from the transaction, the same way the Color Block history does.
function category(item: Tx): 'game' | 'survey' | 'bonus' | 'withdraw' {
  const t = `${item.type ?? ''} ${item.description ?? ''} ${item.gameName ?? ''}`.toLowerCase();
  if (t.includes('withdraw')) return 'withdraw';
  if (t.includes('survey')) return 'survey';
  if (t.includes('bonus') || t.includes('refer')) return 'bonus';
  return 'game';
}

const EMOJI: Record<string, string> = { game: '🎮', survey: '📋', bonus: '🎁', withdraw: '💸' };
const LABEL: Record<string, string> = {
  game: 'Game Reward',
  survey: 'Survey Reward',
  bonus: 'Bonus Coins',
  withdraw: 'Withdrawal',
};

function timeAgo(iso: string): string {
  const date = new Date(iso);
  if (isNaN(date.getTime())) return '';
  const mins = Math.floor((Date.now() - date.getTime()) / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function HistoryScreen() {
  const [items, setItems] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTransactionHistory();
      const list = res.data?.result?.data ?? res.data?.result ?? [];
      setItems(Array.isArray(list) ? list : []);
    } catch {
      setError('Failed to load history. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );
    const Header = () =>
    items.length > 0 ? <Text style={styles.section}>Recent Transactions</Text> : null;

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={NAVY} />
        </Pressable>
        <Text style={styles.headerTitle}>History</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.card}>
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color="#0EA5E9" />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable onPress={load} style={styles.retry}>
              <Text style={styles.retryText}>Try Again</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item, i) => String(item.id ?? i)}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.divider} />}
            ListHeaderComponent={Header}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Text style={styles.emptyEmoji}>🕘</Text>
                <Text style={styles.emptyTitle}>No History Yet</Text>
                <Text style={styles.emptySub}>Your past games and rewards will show up here once you start playing.</Text>
              </View>
            }
            renderItem={({ item }) => {
              const type = category(item);
              const raw = Number(item.coins || 0);
              const isWithdraw = type === 'withdraw' || raw < 0;
              const amount = Math.abs(raw);
              const title = item.gameName || item.description || LABEL[type];

              return (
                <View style={styles.row}>
                  <View style={[styles.bubble, { backgroundColor: isWithdraw ? '#F87171' : '#34D399' }]}>
                    <Text style={styles.bubbleEmoji}>{EMOJI[type]}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label} numberOfLines={1}>{title}</Text>
                    <Text style={styles.time}>{timeAgo(item.createdAt)}</Text>
                  </View>
                  <Text style={[styles.amount, { color: isWithdraw ? '#EF4444' : '#10B981' }]}>
                    {isWithdraw ? '-' : '+'}{amount}
                  </Text>
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#E0F2FE' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 48 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: NAVY, fontSize: 20, fontWeight: '900' },
  spacer: { width: 42 },
  card: { flex: 1, marginHorizontal: 16, marginBottom: 16, borderRadius: 28, padding: 18, backgroundColor: '#FFFFFF' },
  list: { paddingBottom: 20 },
  section: { color: NAVY, fontWeight: '900', fontSize: 17, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  divider: { height: 1, backgroundColor: 'rgba(0,0,0,0.06)' },
  bubble: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  bubbleEmoji: { fontSize: 20 },
  label: { color: NAVY, fontWeight: '800', fontSize: 15 },
  time: { color: '#64748B', fontWeight: '600', fontSize: 12, marginTop: 3 },
  amount: { fontWeight: '900', fontSize: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { color: '#EF4444', fontWeight: '700', textAlign: 'center' },
  retry: { marginTop: 14, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 999, backgroundColor: '#0EA5E9' },
  retryText: { color: '#fff', fontWeight: '900' },
  empty: { alignItems: 'center', paddingTop: 50, paddingHorizontal: 20, gap: 8 },
  emptyEmoji: { fontSize: 40 },
  emptyTitle: { color: NAVY, fontWeight: '900', fontSize: 19, marginTop: 8 },
  emptySub: { color: '#64748B', fontWeight: '600', fontSize: 14, textAlign: 'center', lineHeight: 20 },
});