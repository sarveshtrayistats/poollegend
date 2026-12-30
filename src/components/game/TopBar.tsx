import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../constants/theme';

type Props = {
  botName: string; turn?: 'player' | 'bot'; clock: number; clockMax: number;
  onRestart: () => void; onExit: () => void; onPause: () => void;
};

export default function TopBar({ botName, turn, clock, clockMax, onRestart, onExit, onPause }: Props) {
  const [menu, setMenu] = useState(false);

  const player = (name: string, active: boolean, label: string) => (
    <View style={styles.player}>
      <View style={styles.bar}>
        <View style={[styles.barFill, { width: `${active ? (clock / clockMax) * 100 : 0}%` }]} />
      </View>
      <View style={[styles.avatar, active && { borderColor: colors.gold }]}>
        <Text style={styles.text}>{name[0]}</Text>
      </View>
      <Text style={styles.text}>{name}</Text>
      <Text style={[styles.text, { color: active ? colors.primary : 'transparent' }]}>{label}</Text>
    </View>
  );

  return (
    <View style={styles.row}>
      <Pressable accessibilityLabel="Back to lobby" onPress={onExit} style={styles.round}>
        <Ionicons name="arrow-back" size={20} color="#fff" />
      </Pressable>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {player('You', turn === 'player', 'Your Turn')}
        {player(botName, turn === 'bot', 'Thinking')}
      </View>
      <View>
        <Pressable accessibilityLabel="Match menu" onPress={() => setMenu(!menu)} style={styles.round}>
          <Ionicons name="ellipsis-vertical" size={20} color="#fff" />
        </Pressable>
        {menu && (
          <View style={styles.menu}>
            <Pressable onPress={() => { setMenu(false); onRestart(); }} style={styles.item}><Text style={styles.text}>Restart match</Text></Pressable>
            <Pressable onPress={onExit} style={styles.item}><Text style={styles.text}>Back to lobby</Text></Pressable>
            <Pressable onPress={() => {setMenu(false);onPause();}}style={styles.item}><Text style={styles.text}>Pause</Text></Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 8, zIndex: 10 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  player: { width: 88, alignItems: 'center', gap: 2 },
  bar: { width: 64, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.2)', overflow: 'hidden' },
  barFill: { height: 5, backgroundColor: '#fff' },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)', backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  text: { color: colors.foreground, fontSize: 11, fontWeight: '700' },
  menu: { position: 'absolute', right: 0, top: 48, width: 160, borderRadius: 12, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  item: { padding: 12 },
});
