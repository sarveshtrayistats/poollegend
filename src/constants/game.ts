export const GAME = {
  id: 0,                                          // TODO: offer id from the backend team
  name: 'Pool Pro Master',
  androidPackage: 'com.neuralbyt.poollegends',
} as const;

export const GAME_ID = GAME.id;
export const GAME_PLATFORM = String(GAME_ID);

// Three opponents = three levels. Must match src/game/opponents.ts.
export const TOTAL_LEVELS = 3;