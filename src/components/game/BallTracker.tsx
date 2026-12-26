import { StyleSheet, Text, View } from 'react-native';
import type { EngineState } from '../../game/bridge';

const SOLIDS = [1, 2, 3, 4, 5, 6, 7];
const STRIPES = [9, 10, 11, 12, 13, 14, 15];
const COLORS = ['#f2c40d', '#1f5fd0', '#d92b2b', '#7a2fa8', '#f07f18', '#1e8f4e', '#8c1f28'];

type Props = Pick<EngineState, 'groups' | 'playerBalls' | 'botBalls'>;

export default function BallTracker({ groups, playerBalls, botBalls }: Props) {
  const assigned = Boolean(groups.player);
  const mine = groups.player === 'stripes' ? STRIPES : SOLIDS;
  const theirs = mine === SOLIDS ? STRIPES : SOLIDS;

  const column = (label: string, numbers: number[], left: number[]) => (
    <View style={styles.column}>
      <Text style={styles.label}>{label}</Text>
      {numbers.map((n) => {
        const color = COLORS[(n - 1) % 8];
        return (
          <View key={n} style={[styles.ball, { backgroundColor: n > 8 ? '#f8f5ec' : color }, !left.includes(n) && { opacity: 0.25 }]}>
            {n > 8 && <View style={[styles.stripe, { backgroundColor: color }]} />}
            <View style={styles.cap}><Text style={styles.number}>{n}</Text></View>
          </View>
        );
      })}
    </View>
  );

  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {column(assigned ? 'YOU' : 'SOL', mine, playerBalls)}
      {column(assigned ? 'BOT' : 'STR', theirs, botBalls)}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignItems: 'center', gap: 4 },
  label: { color: '#fff', fontSize: 8, fontWeight: '700' },
  ball: { width: 17, height: 17, borderRadius: 9, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  stripe: { position: 'absolute', left: 0, right: 0, height: 8 },
  cap: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 7, lineHeight: 9, fontWeight: '700', color: '#111' },
});
