import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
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

type Category = 'game' | 'survey' | 'bonus';
type Filter = 'all' | Category;

// Same category rules as the History screen.
function category(item: Tx): Category {
  const t = `${item.type ?? ''} ${item.description ?? ''} ${item.gameName ?? ''}`.toLowerCase();
  if (t.includes('survey')) return 'survey';
  if (t.includes('bonus') || t.includes('refer')) return 'bonus';
  return 'game';
}

const META: Record<Category, { label: string; color: string; icon: keyof typeof Ionicons.glyphMap }> = {
  game: { label: 'Games', color: '#F57C00', icon: 'game-controller' },
  survey: { label: 'Surveys', color: '#1976D2', icon: 'clipboard' },
  bonus: { label: 'Bonus', color: '#D81B60', icon: 'gift' },
};

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'game', label: 'Games' },
  { key: 'survey', label: 'Surveys' },
  { key: 'bonus', label: 'Bonus' },
];

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return (
    d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) +
    '  •  ' +
    d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  );
}

export default function AwardsScreen() {
  const [items, setItems] = useState<Tx[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getTransactionHistory();
      const list = res.data?.result?.data ?? res.data?.result ?? [];
      setItems(Array.isArray(list) ? list : []);
    } catch {
      setError('Failed to load awards. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const totals = useMemo(() => {
    const sum: Record<Category, number> = { game: 0, survey: 0, bonus: 0 };
    items.forEach((i) => {
      sum[category(i)] += Number(i.coins || 0);
    });
    return sum;
  }, [items]);

  const grandTotal = totals.game + totals.survey + totals.bonus;
  const shown = useMemo(
    () => (filter === 'all' ? items : items.filter((i) => category(i) === filter)),
    [items, filter]
  );

  const Summary = () => (
    <View>
      <View style={styles.wallet}>
        <Ionicons name="wallet" size={26} color="#F59E0B" />
        <View style={{ flex: 1 }}>
          <Text style={styles.walletLabel}>Total coins earned</Text>
          <Text style={styles.walletValue}>{grandTotal}</Text>
        </View>
      </View>

      <View style={styles.statsRow}>
        {(Object.keys(META) as Category[]).map((c) => (
          <View key={c} style={styles.statCard}>
            <View style={[styles.statIcon, { backgroundColor: META[c].color }]}>
              <Ionicons name={META[c].icon} size={18} color="#fff" />
            </View>
            <Text style={styles.statValue}>{totals[c]}</Text>
            <Text style={styles.statLabel}>{META[c].label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[styles.filter, filter === f.key && styles.filterOn]}
          >
            <Text style={[styles.filterText, filter === f.key && styles.filterTextOn]}>{f.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={NAVY} />
        </Pressable>
        <Text style={styles.headerTitle}>Awards</Text>
        <View style={styles.spacer} />
      </View>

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
          data={shown}
          keyExtractor={(item, i) => String(item.id ?? i)}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={Summary}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No rewards yet</Text>
              <Text style={styles.emptySub}>Win matches and complete surveys to earn coins.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const type = category(item);
            const meta = META[type];
            return (
              <View style={styles.row}>
                <View style={[styles.rowIcon, { backgroundColor: meta.color }]}>
                  <Ionicons name={meta.icon} size={20} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {item.gameName || item.description || `${meta.label} reward`}
                  </Text>
                  <Text style={styles.rowDate}>{formatDate(item.createdAt)}</Text>
                </View>
                <Text style={styles.rowCoins}>+{Number(item.coins || 0)}</Text>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#E0F2FE' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 48 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: NAVY, fontSize: 20, fontWeight: '900' },
  spacer: { width: 42 },
  list: { paddingHorizontal: 16, paddingBottom: 30, gap: 10 },
  wallet: {
    flexDirection: 'row', alignItems: 'center', gap: 14, padding: 18, borderRadius: 24,
    backgroundColor: '#FFFFFF', marginBottom: 14,
  },
  walletLabel: { color: '#64748B', fontWeight: '700', fontSize: 13 },
  walletValue: { color: NAVY, fontWeight: '900', fontSize: 30 },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  statCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 12, alignItems: 'flex-start' },
  statIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  statValue: { color: NAVY, fontWeight: '900', fontSize: 18 },
  statLabel: { color: '#64748B', fontWeight: '700', fontSize: 12, marginTop: 2 },
  filters: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filter: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#FFFFFF' },
  filterOn: { backgroundColor: NAVY },
  filterText: { color: NAVY, fontWeight: '800', fontSize: 13 },
  filterTextOn: { color: '#FFFFFF' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, backgroundColor: '#FFFFFF',
  },
  rowIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: NAVY, fontWeight: '800', fontSize: 15 },
  rowDate: { color: '#64748B', fontWeight: '600', fontSize: 12, marginTop: 3 },
  rowCoins: { color: '#10B981', fontWeight: '900', fontSize: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { color: '#EF4444', fontWeight: '700', textAlign: 'center' },
  retry: { marginTop: 14, paddingHorizontal: 24, paddingVertical: 10, borderRadius: 999, backgroundColor: '#0EA5E9' },
  retryText: { color: '#fff', fontWeight: '900' },
  empty: { alignItems: 'center', paddingVertical: 30, gap: 6 },
  emptyTitle: { color: NAVY, fontWeight: '900', fontSize: 17 },
  emptySub: { color: '#64748B', fontWeight: '600', fontSize: 14, textAlign: 'center' },
});