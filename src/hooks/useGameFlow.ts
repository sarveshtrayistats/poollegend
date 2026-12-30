import { useCallback, useRef, useState } from 'react';
import { TOTAL_LEVELS } from '../constants/game';
import { reportLevelComplete, reportLevelStart } from '../services/gameSession';

export type Phase = 'loading' | 'playing' | 'levelComplete' | 'gameOver';
export type RunResult = { shots: number; fouls: number; stars: number; score: number };

type Options = {
  highestLevel: number;
  /** Called with the level number when a match begins, so the screen can tell the engine. */
  onBegin: (levelNo: number) => void;
};

export function useGameFlow(initialLevel: number, { highestLevel, onBegin }: Options) {
  const [phase, setPhase] = useState<Phase>('loading');
  const [level, setLevel] = useState(initialLevel);
  const [lastResult, setLastResult] = useState<(RunResult & { level: number; rewardCoins: number; showSurvey: boolean }) | null>(null);
  const [syncing, setSyncing] = useState(false);

  const levelRef = useRef(initialLevel);
  const nextRef = useRef<number | null>(null);
  const pendingRef = useRef<Promise<void> | null>(null);

  const begin = useCallback((lvl: number) => {
    levelRef.current = lvl;
    setLevel(lvl);
    setLastResult(null);
    setPhase('playing');
    void reportLevelStart({ level: lvl, highestLevel: Math.max(lvl, highestLevel) });
    onBegin(lvl);
  }, [highestLevel, onBegin]);

  const complete = useCallback((run: RunResult) => {
    const lvl = levelRef.current;
    setLastResult({ ...run, level: lvl, rewardCoins: 0, showSurvey: false });
    setPhase('levelComplete');
    setSyncing(true);

    const job = reportLevelComplete({
      level: lvl,
      score: run.score,
      stars: run.stars,
      rounds: run.shots,
      highestLevel: Math.max(highestLevel, lvl + 1),
    })
      .then((res) => {
        nextRef.current = res.nextLevel;
        setLastResult((r) =>
          r && r.level === lvl
            ? { ...r, rewardCoins: res.rewardCoins, showSurvey: res.showSurvey }
            : r
        );
      })
      .finally(() => {
        if (pendingRef.current === job) {
          pendingRef.current = null;
          setSyncing(false);
        }
      });
    pendingRef.current = job;
  }, [highestLevel]);

  const fail = useCallback(() => setPhase('gameOver'), []);

  /** Waits for the server answer, then starts the next level. Returns 'finished' after the last one. */
  const next = useCallback(async (): Promise<'started' | 'finished'> => {
    if (pendingRef.current) await pendingRef.current;
    const target = nextRef.current ?? levelRef.current + 1;
    nextRef.current = null;
    if (target > TOTAL_LEVELS) return 'finished';
    begin(target);
    return 'started';
  }, [begin]);

  const retry = useCallback(() => begin(levelRef.current), [begin]);

  return { phase, level, lastResult, syncing, setPhase, begin, complete, fail, next, retry };
}