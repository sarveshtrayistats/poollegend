// Source: rendering/aim.js. Imports removed; constants come from the constants chunk.
export const POOL_AIM_SRC = String.raw`
function rayHit(cue, dx, dy, balls) {
  let best = Infinity;
  let hitBall = null;
  for (const b of balls) {
    if (!b.active || b.number === 0) continue;
    const ox = b.x - cue.x;
    const oy = b.y - cue.y;
    const t = ox * dx + oy * dy;
    if (t <= 0) continue;
    const perp2 = ox * ox + oy * oy - t * t;
    const R2 = (BALL_R * 2) * (BALL_R * 2);
    if (perp2 > R2) continue;
    const d = t - Math.sqrt(R2 - perp2);
    if (d < best) {
      best = d;
      hitBall = b;
    }
  }
  const wall = wallDistance(cue, dx, dy);
  if (!hitBall || wall < best) {
    return { x: cue.x + dx * wall, y: cue.y + dy * wall, ball: null };
  }
  return { x: cue.x + dx * best, y: cue.y + dy * best, ball: hitBall };
}

function wallDistance(cue, dx, dy) {
  const pad = BALL_R;
  let t = Infinity;
  if (dx > 1e-6) t = Math.min(t, (PLAY_W - pad - cue.x) / dx);
  if (dx < -1e-6) t = Math.min(t, (pad - cue.x) / dx);
  if (dy > 1e-6) t = Math.min(t, (PLAY_H - pad - cue.y) / dy);
  if (dy < -1e-6) t = Math.min(t, (pad - cue.y) / dy);
  return Math.max(0, t);
}

function drawAim(ctx, scene, X, Y, S) {
  const balls = scene.balls;
  const aim = scene.aim;
  const cue = balls.find((b) => b.number === 0 && b.active);
  if (!cue) return;
  const dx = Math.cos(aim.angle);
  const dy = Math.sin(aim.angle);
  const hit = rayHit(cue, dx, dy, balls);
  const cx = X(cue.x);
  const cy = Y(cue.y);
  const ex = X(hit.x);
  const ey = Y(hit.y);
  const r = S(BALL_R);

  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = S(0.6);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = Math.max(1.5, S(0.25));
  ctx.beginPath();
  ctx.moveTo(cx + dx * r, cy + dy * r);
  ctx.lineTo(ex - dx * r * 0.9, ey - dy * r * 0.9);
  ctx.stroke();

  const blocked = hit.ball && scene.canHit && !scene.canHit(hit.ball.number);
  if (blocked) {
    const d = r * 0.7;
    ctx.strokeStyle = "#ef1c25";
    ctx.lineWidth = Math.max(2, S(0.35));
    ctx.beginPath();
    ctx.arc(ex, ey, r, 0, Math.PI * 2);
    ctx.moveTo(ex - d, ey - d);
    ctx.lineTo(ex + d, ey + d);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.arc(ex, ey, r, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.82)";
  ctx.lineWidth = Math.max(1, S(0.16));
  ctx.stroke();

  if (hit.ball) {
    const ox = hit.ball.x - hit.x;
    const oy = hit.ball.y - hit.y;
    const len = Math.hypot(ox, oy) || 1;
    const ux = ox / len;
    const uy = oy / len;
    const fromX = X(hit.ball.x) + ux * r;
    const fromY = Y(hit.ball.y) + uy * r;
    ctx.beginPath();
    ctx.moveTo(fromX, fromY);
    ctx.lineTo(fromX + ux * S(4), fromY + uy * S(4));
    ctx.strokeStyle = "rgba(255,255,255,0.34)";
    ctx.lineWidth = Math.max(1.5, S(0.28));
    ctx.lineCap = "round";
    ctx.stroke();
  }
  ctx.restore();
}

function drawCue(ctx, scene, X, Y, S) {
  const balls = scene.balls;
  const aim = scene.aim;
  const cue = balls.find((b) => b.number === 0 && b.active);
  if (!cue) return;
  const dx = Math.cos(aim.angle);
  const dy = Math.sin(aim.angle);
  const strike = aim.strike || 0;
  const pull = (1 + aim.power * 12) * (1 - strike * strike);
  const tip = { x: cue.x - dx * (BALL_R + pull), y: cue.y - dy * (BALL_R + pull) };
  const butt = { x: tip.x - dx * 78, y: tip.y - dy * 78 };
  const nx = -dy;
  const ny = dx;
  const tipHalf = S(0.26);
  const buttHalf = S(0.6);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(X(tip.x) + nx * tipHalf, Y(tip.y) + ny * tipHalf);
  ctx.lineTo(X(butt.x) + nx * buttHalf, Y(butt.y) + ny * buttHalf);
  ctx.lineTo(X(butt.x) - nx * buttHalf, Y(butt.y) - ny * buttHalf);
  ctx.lineTo(X(tip.x) - nx * tipHalf, Y(tip.y) - ny * tipHalf);
  ctx.closePath();
  const g = ctx.createLinearGradient(X(tip.x), Y(tip.y), X(butt.x), Y(butt.y));
  g.addColorStop(0, "#f8ead0");
  g.addColorStop(0.12, "#dbb87d");
  g.addColorStop(0.55, "#9a6234");
  g.addColorStop(1, "#3c1f11");
  ctx.fillStyle = g;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(X(tip.x) + nx * tipHalf, Y(tip.y) + ny * tipHalf);
  ctx.lineTo(X(tip.x) - nx * tipHalf, Y(tip.y) - ny * tipHalf);
  ctx.lineTo(X(tip.x - dx * 1.3) - nx * tipHalf * 1.05, Y(tip.y - dy * 1.3) - ny * tipHalf * 1.05);
  ctx.lineTo(X(tip.x - dx * 1.3) + nx * tipHalf * 1.05, Y(tip.y - dy * 1.3) + ny * tipHalf * 1.05);
  ctx.closePath();
  ctx.fillStyle = "#3a6ea5";
  ctx.fill();
  ctx.restore();
}
`;