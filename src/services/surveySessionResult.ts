export interface SurveySessionResult {
  source: string;
  levelId: string | null;
  fulfilled: boolean;
  ok?: boolean;
  coins?: string;
  message?: string;
  timestamp: number;
}

let pending: SurveySessionResult | null = null;

/** Called by the survey screen when the player leaves it. */
export function publishSurveySessionResult(result: SurveySessionResult) {
  pending = result;
}

/**
 * Called by the game when the player returns from the survey.
 * Returns the result only if it matches the source that opened the survey,
 * and clears it so it is read once.
 */
export async function consumePendingSurveyResult(source: string): Promise<SurveySessionResult | null> {
  if (!pending) return null;
  if (pending.source !== source) return null;
  const result = pending;
  pending = null;
  return result;
}