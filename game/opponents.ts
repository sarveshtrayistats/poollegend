// Opponent order defines progression: index 0 is level 1.
export const OPPONENTS = [
  { id: 'rookie', name: 'Rookie', tagline: 'Loose aim, soft touch. Warm up here.', stars: 1 },
  { id: 'pro', name: 'Sharky', tagline: 'Pots the open balls and plays safe.', stars: 2 },
  { id: 'master', name: 'Ace', tagline: 'Reads the table. Runs it out.', stars: 3 },
] as const;

export type OpponentId = (typeof OPPONENTS)[number]['id'];

/** Opponent id -> level number (1-based), used by useGameFlow and the server. */
export const opponentNumber = (id: string): number => {
  const i = OPPONENTS.findIndex((o) => o.id === id);
  return i < 0 ? 1 : i + 1;
};

export const opponentId = (no: number): OpponentId => OPPONENTS[Math.min(Math.max(no, 1), OPPONENTS.length) - 1].id;