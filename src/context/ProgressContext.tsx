import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';

const KEY = 'unlockedLevel';
const Ctx = createContext({ unlockedLevel: 1, unlock: (_level: number) => {} });

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [unlockedLevel, setLevel] = useState(1);

  const unlock = useCallback((level: number) => {
    setLevel((current) => {
      const next = Math.max(current, level);
      AsyncStorage.setItem(KEY, String(next)).catch(() => {});
      return next;
    });
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => v && unlock(Number(v) || 1)).catch(() => {});
  }, [unlock]);

  return <Ctx.Provider value={{ unlockedLevel, unlock }}>{children}</Ctx.Provider>;
}

export const useProgress = () => useContext(Ctx);
