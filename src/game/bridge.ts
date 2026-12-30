export type Turn = 'player' | 'bot';
export type Group = 'solids' | 'stripes' | null;

export interface EngineState {
  turn: Turn;
  phase: string;
  groups: { player: Group; bot: Group };
  playerBalls: number[];
  botBalls: number[];
  message: string;
  tone: 'good' | 'bad' | 'neutral';
  detail: string;
  ballInHand: boolean;
  winner: Turn | null;
  clock: number;
  clockMax: number;
  spin: { x: number; y: number };
  guideOn: boolean;
}

/** Messages the engine sends to the native app. */
export type EngineToNative =
  | { type: 'ready' }
  | { type: 'heartbeat' }
  | { type: 'visibility'; hidden: boolean }
  | { type: 'diagnostic'; message: string }
  | { type: 'error'; message: string; fatal?: boolean }
  | { type: 'state'; state: EngineState }
  | { type: 'levelComplete'; level: string; shots: number; fouls: number; botRemaining: number }
  | { type: 'gameOver'; level: string; shots: number; fouls: number; reason?: string };

/** Messages the native app sends to the engine. */
export type NativeToEngine =
  | { type: 'start'; level: string; nonce: number }
  | { type: 'power'; value: number }
  | { type: 'release'; cancelled: boolean }
  | { type: 'nudge'; delta: number }
  | { type: 'spin'; x: number; y: number }
  | { type: 'guide' }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'suspend'; value: boolean }
  | { type: 'restart' };