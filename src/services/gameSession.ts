import { GAME_ID, getUserAllCoins, postGameProgress, postLevelProgress, postStartGameSession } from './api';

export interface LevelStartInput {
  level: number;
  highestLevel: number;
}

export interface LevelCompleteInput {
  level: number;
  score: number;
  stars: number;
  rounds: number;
  highestLevel: number;
}

export interface LevelCompleteResult {
  ok: boolean;
  nextLevel: number | null;
  rewardCoins: number;
  showSurvey: boolean;
  showRewardedAd: boolean;
  showRating: boolean;
}

// Every call runs after the previous one, so the server sees events in the order the player made them.
let tail: Promise<unknown> = Promise.resolve();

function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const run = tail.then(job);
  tail = run.catch(() => undefined); // the queue itself never rejects
  return run;
}

/** The player's current coin balance. Falls back to 0 so the session body is never empty. */
async function currentCoins(): Promise<number> {
  try {
    const res = await getUserAllCoins();
    const total = res.data?.result?.result?.totalCoins ?? res.data?.result?.totalCoins;
    return typeof total === 'number' ? total : 0;
  } catch {
    return 0;
  }
}

/** Same session body the Color Block game sends to startGameSession. */
async function startBody(level: number, highestLevel: number) {
  const coins = await currentCoins();
  return {
    gameId: GAME_ID,
    currentLevel: level,
    highestLevel,
    totalCoins: coins,
    coins,
    score: 0,
    gems: 0,
    totalStars: 0,
    playTime: 0,
  };
}

/** Level starts (first start, "next", retry): startGameSession, then levelProgress with status 0. */
export function reportLevelStart(input: LevelStartInput): Promise<void> {
  return enqueue(async () => {
    try {
      await postStartGameSession(await startBody(input.level, input.highestLevel));
    } catch (e) {
      console.warn('startGameSession failed', e);
    }
    try {
      await postLevelProgress({
        gameId: GAME_ID,
        currentLevel: input.level,
        status: 0,
      });
    } catch (e) {
      console.warn('levelProgress(0) failed', e);
    }
  });
}

/**
 * Level completed: gameProgress and levelProgress (status 1) together, then startGameSession
 * for the next level so the server already points at it. The server decides the reward and next level.
 */
export function reportLevelComplete(input: LevelCompleteInput): Promise<LevelCompleteResult> {
  return enqueue(async (): Promise<LevelCompleteResult> => {
    const failed: LevelCompleteResult = {
      ok: false,
      nextLevel: null,
      rewardCoins: 0,
      showSurvey: false,
      showRewardedAd: false,
      showRating: false,
    };
    try {
      const [, res] = await Promise.all([
        postGameProgress({
          gameId: GAME_ID,
          currentLevel: input.level,
          currentScore: input.score,
          totalStars: input.stars,
          moves: input.rounds,
          highestLevel: input.highestLevel,
        }).catch((e) => {
          console.warn('gameProgress failed', e);
          return null;
        }),
        postLevelProgress({
          gameId: GAME_ID,
          currentLevel: input.level,
          status: 1,
          levelRating: input.stars,
        }),
      ]);

      const r = res?.data?.result ?? {};
      const ok = res?.data?.success !== false;
      const nextLevel = Number.isInteger(r.nextLevel) && r.nextLevel >= 1 ? r.nextLevel : null;

      if (ok) {
        const following = nextLevel ?? input.level + 1;
        await postStartGameSession(await startBody(following, Math.max(input.highestLevel, following))).catch(
          (e) => console.warn('startGameSession(next) failed', e)
        );
      }

      return {
        ok,
        nextLevel,
        rewardCoins: Number(r.rewardCoins) || 0,
        showSurvey: ok && r.showSurvey === true,
        showRewardedAd: ok && r.showRewardedAd === true,
        showRating: ok && r.showRating === true,
      };
    } catch (e) {
      console.warn('level complete failed', e);
      return failed;
    }
  });
}