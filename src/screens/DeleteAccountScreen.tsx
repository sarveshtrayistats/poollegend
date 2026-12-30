import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSession } from '../context/SessionContext';
import { deleteUserAccount, getErrorMessage } from '../services/api';
import { storage } from '../services/storage';

const NAVY = '#14235E';

const POINTS = [
  'All saved progress will be lost',
  'Coins, stars and stats will be erased',
  'This cannot be undone',
];

export default function DeleteAccountScreen() {
  const { signOut } = useSession();
  const [loading, setLoading] = useState(false);

  const performDelete = async () => {
    setLoading(true);
    try {
      const userId = await storage.getUserId();
      if (!userId) throw new Error('Please log in again to delete your account.');

      const res = await deleteUserAccount(userId);
      if (res.data?.result?.success === false) {
        throw new Error(res.data?.result?.message || 'Could not delete account. Please try again.');
      }

      await signOut();
      router.replace('/login');
    } catch (err: any) {
      setLoading(false);
      Alert.alert('Error', getErrorMessage(err, 'Could not delete account. Please try again.'));
    }
  };

  const confirm = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: performDelete },
      ]
    );
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={NAVY} />
        </Pressable>
        <Text style={styles.headerTitle}>Delete Account</Text>
        <View style={styles.spacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.warnCircle}>
            <Ionicons name="warning" size={40} color="#E11D35" />
          </View>

          <Text style={styles.title}>Delete Your Account</Text>
          <Text style={styles.desc}>
            Deleting your account will permanently remove all your game data, stats and progress. This action cannot be undone.
          </Text>

          <View style={styles.list}>
            {POINTS.map((t, i) => (
              <View key={t}>
                <View style={styles.listRow}>
                  <View style={styles.xCircle}>
                    <Ionicons name="close" size={16} color="#fff" />
                  </View>
                  <Text style={styles.listText}>{t}</Text>
                </View>
                {i < POINTS.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </View>

          <Pressable
            onPress={confirm}
            disabled={loading}
            style={({ pressed }) => [styles.deleteBtn, (loading || pressed) && styles.pressed]}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="trash-outline" size={22} color="#fff" />
                <Text style={styles.deleteText}>Delete My Account</Text>
              </>
            )}
          </Pressable>

          <Pressable onPress={() => router.back()} disabled={loading} style={styles.cancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#E0F2FE' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingTop: 48 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: NAVY, fontSize: 20, fontWeight: '900' },
  spacer: { width: 42 },
  content: { padding: 16, paddingBottom: 40 },
  card: { borderRadius: 32, padding: 22, backgroundColor: '#FFFFFF', alignItems: 'center', gap: 10 },
  warnCircle: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: '#FEE2E2',
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  title: { color: NAVY, fontSize: 24, fontWeight: '900', textAlign: 'center' },
  desc: { color: '#475A86', fontWeight: '600', fontSize: 14, lineHeight: 21, textAlign: 'center', marginBottom: 8 },
  list: { alignSelf: 'stretch', borderRadius: 20, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 14, paddingVertical: 6 },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  xCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#EF4455', alignItems: 'center', justifyContent: 'center' },
  listText: { flex: 1, color: NAVY, fontWeight: '700', fontSize: 14 },
  divider: { height: 1, marginLeft: 38, backgroundColor: '#E2E8F0' },
  deleteBtn: {
    alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    height: 54, borderRadius: 27, backgroundColor: '#E11D35', marginTop: 10,
  },
  deleteText: { color: '#fff', fontWeight: '900', fontSize: 17 },
  pressed: { opacity: 0.85 },
  cancel: {
    alignSelf: 'stretch', height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#C9E3FB',
  },
  cancelText: { color: NAVY, fontWeight: '900', fontSize: 16 },
});