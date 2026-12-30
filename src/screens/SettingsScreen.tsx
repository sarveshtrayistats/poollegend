import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSession } from '../context/SessionContext';
import { getUserAllCoins } from '../services/api';
import { getSoundEnabled, setSoundEnabled, storage } from '../services/storage';

const NAVY = '#1A2B56';

export default function SettingsScreen() {
  const { signOut } = useSession();
  const [name, setName] = useState('Player');
  const [coins, setCoins] = useState(0);
  const [soundOn, setSoundOn] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      storage.getUserName().then((n) => alive && setName(n || 'Player')).catch(() => {});
      getSoundEnabled().then((v) => alive && setSoundOn(v)).catch(() => {});
      getUserAllCoins()
        .then((res) => {
          const total = res.data?.result?.totalCoins ?? res.data?.result?.result?.totalCoins;
          if (alive && typeof total === 'number') setCoins(total);
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }, [])
  );

  const toggleSound = async (next: boolean) => {
    setSoundOn(next);
    await setSoundEnabled(next).catch(() => {});
  };

  const logout = async () => {
    await signOut();
    router.replace('/login');
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={NAVY} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{name.charAt(0).toUpperCase()}</Text>
          </View>
          <Text style={styles.name}>{name}</Text>
          <View style={styles.walletPill}>
            <Ionicons name="wallet" size={16} color="#F59E0B" />
            <Text style={styles.walletText}>{coins} coins</Text>
          </View>
        </View>

        <Text style={styles.section}>Game</Text>
        <MenuRow
          icon="time"
          label="Sound"
          right={<Switch value={soundOn} onValueChange={toggleSound} trackColor={{ false: '#CBD5E1', true: '#4CAF50' }} thumbColor="#fff" />}
        />
        <MenuRow icon="help-circle" label="Refer & Earn" onPress={() => router.push('/refer')} />
        <MenuRow icon="document-text" label="Rewards Disclaimer" onPress={() => router.push('/disclaimer')} />
        <MenuRow icon="help" label="FAQ" onPress={() => router.push('/faq')} />

        <Text style={styles.section}>Account</Text>
        <MenuRow icon="trash" label="Delete Account" danger onPress={() => router.push('/delete-account')} />
        <Pressable onPress={logout} style={styles.logout}>
          <Ionicons name="log-out-outline" size={20} color="#fff" />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

function MenuRow({
  icon,
  label,
  onPress,
  right,
  danger,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.row}>
      <Ionicons name={icon} size={20} color={danger ? '#EF4444' : NAVY} />
      <Text style={[styles.rowLabel, danger && { color: '#EF4444' }]}>{label}</Text>
      {right ?? <Ionicons name="chevron-forward" size={18} color="#94A3B8" />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#E0F2FE' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 48 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: NAVY, fontSize: 20, fontWeight: '900' },
  spacer: { width: 42 },
  content: { padding: 20, gap: 10, paddingBottom: 40 },
  profile: { alignItems: 'center', gap: 6, marginBottom: 12 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: '#0EA5E9', alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 30, fontWeight: '900' },
  name: { color: NAVY, fontSize: 20, fontWeight: '900' },
  walletPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 999, backgroundColor: '#FFFFFF',
  },
  walletText: { color: NAVY, fontWeight: '800' },
  section: { color: '#64748B', fontSize: 12, fontWeight: '800', letterSpacing: 1.5, marginTop: 14, marginBottom: 4 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  rowLabel: { flex: 1, color: NAVY, fontWeight: '700', fontSize: 15 },
  logout: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 24,
    height: 52, borderRadius: 26, backgroundColor: '#1A2B56',
  },
  logoutText: { color: '#fff', fontWeight: '900', fontSize: 16 },
});