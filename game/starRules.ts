/** 3 stars with no fouls, 2 with one foul, 1 otherwise. */
export function starsFor(fouls: number): 1 | 2 | 3 {
  if (fouls === 0) return 3;
  if (fouls === 1) return 2;
  return 1;
}