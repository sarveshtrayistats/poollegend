// Source: data/levels.js. Avatar imports removed (avatars are native assets); names and taglines kept.
export const POOL_LEVELS_SRC = String.raw`
var POOL_OPPONENTS = [
  { id: "rookie", name: "Rookie", tagline: "Loose aim, soft touch. Warm up here.", stars: 1 },
  { id: "pro", name: "Sharky", tagline: "Pots the open balls and plays safe.", stars: 2 },
  { id: "master", name: "Ace", tagline: "Reads the table. Runs it out.", stars: 3 },
];

function levelById(id) {
  for (var i = 0; i < POOL_OPPONENTS.length; i += 1) {
    if (POOL_OPPONENTS[i].id === id) return POOL_OPPONENTS[i];
  }
  return POOL_OPPONENTS[1];
}
`;