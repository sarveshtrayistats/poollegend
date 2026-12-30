/** Stars from the bot's remaining balls when the player sinks the 8. */
export function starsFor(botRemaining: number): 1 | 2 | 3 {
  if (botRemaining >= 3) return 3;
  if (botRemaining === 2) return 2;
  return 1;
}