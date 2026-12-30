import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { openSupportLink, SUPPORT_EMAIL, SupportLink } from '../constants/support';

const NAVY = '#1A2B56';
const ACCENTS = ['#FF6B9D', '#4ECDC4', '#FFD25C', '#8B7CF6', '#3FA9F5'];
const MUTED_TEXT = '#64748B';

type Item = { id: string; question: string; answer: string; links?: SupportLink[] };

const FAQ_DATA: Item[] = [
  {
    id: 'q1',
    question: 'What is Pool Pro Master?',
    answer: 'Pool Pro Master is an 8-ball pool game. Play three opponents, one table at a time, and sink the 8 ball to win.',
  },
  {
    id: 'q2',
    question: 'How can I earn coins?',
    answer: 'You earn coins by winning matches for the first time and by completing surveys.',
  },
  {
    id: 'q3',
    question: 'Is Pool Pro Master free to play?',
    answer: 'Yes. The game is completely free to play. Create your account and start playing right away.',
  },
  {
    id: 'q4',
    question: 'How are stars awarded?',
    answer: 'Stars depend on how many balls your opponent still has to pot when you sink the 8. Three or more balls left gives 3 stars, two balls left gives 2 stars, and fewer than two gives 1 star.',
  },
  {
    id: 'q5',
    question: 'Can I replay an opponent?',
    answer: 'Yes. Replay any unlocked opponent to improve your stars. Coins are only given the first time you win against an opponent.',
  },
  {
    id: 'q6',
    question: 'Where can I see my rewards?',
    answer: 'Open Settings to see your coin balance. Open History to see every coin transaction.',
  },
  {
    id: 'q7',
    question: 'How do I aim and shoot?',
    answer: 'Drag on the table to set the aim direction. Pull the power meter down to set the strength, then release to shoot. Slide back up before releasing to cancel the shot. Use Fine Aim to nudge the angle, and the hit point picker to add spin.',
  },
  {
    id: 'q8',
    question: 'What happens if I run out of time?',
    answer: 'Each shot has a 30-second clock. If it runs out, it counts as a foul and your opponent gets ball in hand.',
  },
  {
    id: 'q9',
    question: 'Is my progress and data safe?',
    answer: 'Yes. Your progress and coins are stored on your account, so they follow you across devices.',
  },
  {
    id: 'q10',
    question: 'How do I contact support?',
    answer: `Join our Discord server for quick help from the community and our team, or email ${SUPPORT_EMAIL}. You can also visit icashiq.com.`,
    links: ['discord', 'email', 'website'],
  },
];

const LINK_META: Record<SupportLink, { label: string; icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  discord: { label: 'Join our Discord server', icon: 'logo-discord', color: '#5865F2' },
  email: { label: SUPPORT_EMAIL, icon: 'mail-outline', color: '#0EA5E9' },
  website: { label: 'Visit icashiq.com', icon: 'globe-outline', color: '#16A34A' },
};

export default function FAQScreen() {
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FAQ_DATA;
    return FAQ_DATA.filter((i) => i.question.toLowerCase().includes(q) || i.answer.toLowerCase().includes(q));
  }, [query]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back} hitSlop={10}>
          <Ionicons name="chevron-back" size={22} color={NAVY} />
        </Pressable>
        <Text style={styles.headerTitle}>FAQ</Text>
        <View style={styles.spacer} />
      </View>

      <View style={styles.card}>
        <Text style={styles.sub}>Find answers to common questions</Text>

        <View style={styles.search}>
          <Ionicons name="search" size={20} color="#94A3B8" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search questions..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
        </View>

        <ScrollView contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {items.map((item, index) => {
            const accent = ACCENTS[index % ACCENTS.length];
            const open = openId === item.id;
            return (
              <View key={item.id} style={[styles.faqCard, { borderLeftColor: accent }]}>
                <Pressable onPress={() => setOpenId(open ? null : item.id)} style={styles.questionRow}>
                  <View style={[styles.qBubble, { backgroundColor: accent }]}>
                    <Text style={styles.qText}>Q</Text>
                  </View>
                  <Text style={styles.question}>{item.question}</Text>
                  <Ionicons name={open ? 'chevron-down' : 'chevron-forward'} size={18} color={open ? accent : '#94A3B8'} />
                </Pressable>

                {open && (
                  <>
                    <Text style={styles.answer}>{item.answer}</Text>
                    {item.links && (
                      <View style={styles.linkList}>
                        {item.links.map((kind) => {
                          const meta = LINK_META[kind];
                          return (
                            <Pressable
                              key={kind}
                              onPress={() => openSupportLink(kind)}
                              style={[styles.linkButton, { borderColor: meta.color }]}
                            >
                              <Ionicons name={meta.icon} size={16} color={meta.color} />
                              <Text style={[styles.linkText, { color: meta.color }]} numberOfLines={1}>{meta.label}</Text>
                              <Ionicons name="open-outline" size={14} color={meta.color} />
                            </Pressable>
                          );
                        })}
                      </View>
                    )}
                  </>
                )}
              </View>
            );
          })}

          {items.length === 0 && <Text style={styles.empty}>No questions match "{query}".</Text>}
        </ScrollView>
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
  sub: { color: MUTED_TEXT, textAlign: 'center', marginBottom: 14, fontWeight: '600', fontSize: 14 },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, marginBottom: 14,
    borderRadius: 16, borderWidth: 1.5, borderColor: '#CBD5E1', backgroundColor: '#F8FAFC',
  },
  searchInput: { flex: 1, color: '#0F172A', fontWeight: '600', fontSize: 15, paddingVertical: 12 },
  list: { gap: 12, paddingBottom: 20 },
  faqCard: {
    borderRadius: 16, padding: 16, borderWidth: 1, borderColor: '#E2E8F0', borderLeftWidth: 4, backgroundColor: '#F8FAFC',
  },
  questionRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  qBubble: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  qText: { color: '#fff', fontWeight: '900', fontSize: 14 },
  question: { color: NAVY, fontWeight: '800', fontSize: 14, flex: 1 },
  answer: { color: MUTED_TEXT, fontWeight: '600', fontSize: 13, lineHeight: 20, marginTop: 12, paddingLeft: 42 },
  linkList: { marginTop: 12, paddingLeft: 42, gap: 8 },
  linkButton: {
    flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 9, paddingHorizontal: 12,
    borderRadius: 12, borderWidth: 1.5, backgroundColor: '#FFFFFF',
  },
  linkText: { flex: 1, fontWeight: '800', fontSize: 13 },
  empty: { color: MUTED_TEXT, fontWeight: '600', fontSize: 15, textAlign: 'center', paddingVertical: 40 },
});

