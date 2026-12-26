import { useLocalSearchParams } from 'expo-router';
import PoolGameScreen from '@/screens/game/PoolGameScreen';
import { OPPONENTS } from '@/game/opponents';

export default function Game() {
  const { level } = useLocalSearchParams<{ level?: string }>();
  const id = OPPONENTS.some((o) => o.id === level) ? (level as string) : OPPONENTS[0].id;
  return <PoolGameScreen opponentId={id} />;
}