import { useLocalSearchParams } from 'expo-router';
import PoolGameScreen from '../src/screens/PoolGameScreen';
import { OPPONENTS } from '../src/game/opponents';

export default function Game() {
  const { level } = useLocalSearchParams<{ level?: string }>();
  const id = OPPONENTS.some((o) => o.id === level) ? (level as string) : OPPONENTS[0].id;
  return <PoolGameScreen opponentId={id} />;
}