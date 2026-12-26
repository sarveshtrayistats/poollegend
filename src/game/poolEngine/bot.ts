// Source: engine/bot.js. Imports removed, logic unchanged.
export const POOL_BOT_SRC = String.raw`
var BOT_SKILL = {
  rookie: { error: 0.05, spread: 3, miss: 0.32 },
  pro: { error: 0.018, spread: 2, miss: 0.1 },
  master: { error: 0.006, spread: 1, miss: 0 },
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function jitter(amount) {
  return (Math.random() * 2 - 1) * amount;
}

function chooseShot(game, levelId) {
  const skill = BOT_SKILL[levelId] || BOT_SKILL.pro;
  const balls = game.world.balls;
  const cue = balls.find((b) => b.number === 0);
  const own = game.groups.bot;
  const onEight = own ? remainingOf(balls, own).length === 0 : false;

  let targets = balls.filter((b) => b.active && b.number !== 0);
  if (own) {
    targets = onEight
      ? targets.filter((b) => b.number === 8)
      : targets.filter((b) => groupOf(b.number) === own);
  } else {
    targets = targets.filter((b) => b.number !== 8);
  }
  if (!targets.length) targets = balls.filter((b) => b.active && b.number !== 0);
  if (!cue || !targets.length) return { angle: -Math.PI / 2, power: 0.6 };

  const shots = [];
  targets.forEach((ball) => {
    POCKETS.forEach((pocket) => {
      const shot = buildShot(cue, ball, pocket, balls);
      if (shot) shots.push(shot);
    });
  });
  shots.sort((a, b) => b.score - a.score);
  const pool = shots.slice(0, skill.spread);
  const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;

  if (!pick || Math.random() < skill.miss) {
    let nearest = null;
    targets.forEach((ball) => {
      const d = Math.hypot(ball.x - cue.x, ball.y - cue.y);
      if (!nearest || d < nearest.d) nearest = { ball: ball, d: d };
    });
    const angle = Math.atan2(nearest.ball.y - cue.y, nearest.ball.x - cue.x);
    return { angle: angle + jitter(skill.error), power: 0.55 + Math.random() * 0.2 };
  }

  return { angle: pick.angle + jitter(skill.error), power: clamp(pick.power, 0.35, 0.95) };
}

function buildShot(cue, ball, pocket, balls) {
  const pdx = pocket.x - ball.x;
  const pdy = pocket.y - ball.y;
  const toPocket = Math.hypot(pdx, pdy);
  if (toPocket < 0.001) return null;
  const ux = pdx / toPocket;
  const uy = pdy / toPocket;

  const ghostX = ball.x - ux * BALL_R * 2;
  const ghostY = ball.y - uy * BALL_R * 2;
  const cdx = ghostX - cue.x;
  const cdy = ghostY - cue.y;
  const toGhost = Math.hypot(cdx, cdy);
  if (toGhost < BALL_R) return null;

  const ax = cdx / toGhost;
  const ay = cdy / toGhost;
  const cos = ax * ux + ay * uy;
  if (cos < 0.2) return null;

  if (!clearPath(balls, cue.x, cue.y, ghostX, ghostY, [0, ball.number])) return null;
  if (!clearPath(balls, ball.x, ball.y, pocket.x, pocket.y, [ball.number])) return null;

  let score = cos * 2.2 + (1 - toPocket / PLAY_H) * 1.1 + (1 - toGhost / PLAY_H) * 0.9;

  // Steer away from shots that roll the cue ball straight into a pocket.
  const along = ax * ux + ay * uy;
  let tx = ax - ux * along;
  let ty = ay - uy * along;
  const tl = Math.hypot(tx, ty);
  if (tl > 0.05) {
    tx /= tl;
    ty /= tl;
    for (const p of POCKETS) {
      const px = p.x - ball.x;
      const py = p.y - ball.y;
      const pl = Math.hypot(px, py) || 1;
      if ((px / pl) * tx + (py / pl) * ty > 0.985) score -= 2.6;
    }
  }
  for (const p of POCKETS) {
    if (pointToSegment(p.x, p.y, cue.x, cue.y, ghostX, ghostY) < POCKET_R * 0.9) score -= 3;
  }

  const power = clamp(0.32 + (toGhost + toPocket) / 230 + (1 - cos) * 0.35, 0.32, 0.95);

  return { angle: Math.atan2(cdy, cdx), power: power, score: score };
}

function clearPath(balls, x1, y1, x2, y2, ignore) {
  for (const ball of balls) {
    if (!ball.active || ignore.includes(ball.number)) continue;
    if (pointToSegment(ball.x, ball.y, x1, y1, x2, y2) < BALL_R * 2 - 0.05) return false;
  }
  return true;
}

function pointToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq === 0 ? 0 : clamp(((px - x1) * dx + (py - y1) * dy) / lengthSq, 0, 1);
  const cx = x1 + t * dx;
  const cy = y1 + t * dy;
  return Math.hypot(px - cx, py - cy);
}
`;