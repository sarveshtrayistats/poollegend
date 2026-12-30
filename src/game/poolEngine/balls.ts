// Source: rendering/balls.js. Imports removed; LIGHT/LX/LY/LZ renamed to BALL_LIGHT/BALL_LX/BALL_LY/BALL_LZ.
export const POOL_BALLS_SRC = String.raw`
var CAP_COS = Math.cos((42 * Math.PI) / 180);
var BAND_SIN = Math.sin((37 * Math.PI) / 180);
var WHITE_TEX = [249, 246, 237];

var BALL_LIGHT = (function () {
  var l = [-0.42, -0.58, 0.7];
  var n = Math.hypot(l[0], l[1], l[2]);
  return [l[0] / n, l[1] / n, l[2] / n];
})();
var BALL_LX = BALL_LIGHT[0];
var BALL_LY = BALL_LIGHT[1];
var BALL_LZ = BALL_LIGHT[2];

// One reusable texture per ball number, including across re-racks. Pocket
// animations scale the sprite rather than reallocating image data every frame.
var ballSprites = new Map();

function ballTexture(ball, radiusPx) {
  const res = Math.max(20, Math.min(48, Math.round(radiusPx * 4)));
  const m = ball.rot;
  const key = res + ":" + m.map((v) => v.toFixed(2)).join(",");
  let sprite = ballSprites.get(ball.number);
  if (sprite && sprite.key === key) return sprite;

  if (!sprite) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Unable to create ball texture");
    sprite = { canvas: canvas, ctx: ctx, img: null, key: null };
    ballSprites.set(ball.number, sprite);
  }
  const canvas = sprite.canvas;
  if (!sprite.img || canvas.width !== res) {
    canvas.width = res;
    canvas.height = res;
    sprite.img = sprite.ctx.createImageData(res, res);
  }
  const c = sprite.ctx;
  const img = sprite.img;
  const data = img.data;
  const R = res / 2;
  const rgb = ball.number === 0 ? [252, 250, 246] : BALL_RGB[ball.number] || [210, 210, 210];
  const stripe = ball.stripe;

  for (let y = 0; y < res; y += 1) {
    const v = (y + 0.5 - R) / R;
    for (let x = 0; x < res; x += 1) {
      const u = (x + 0.5 - R) / R;
      const r2 = u * u + v * v;
      if (r2 >= 1) continue;
      const z = Math.sqrt(1 - r2);

      const lx = m[0] * u + m[3] * v + m[6] * z;
      const ly = m[1] * u + m[4] * v + m[7] * z;
      const lz = m[2] * u + m[5] * v + m[8] * z;

      let base = rgb;
      if (lz > CAP_COS) base = WHITE_TEX;
      else if (stripe && Math.abs(ly) >= BAND_SIN) base = WHITE_TEX;
      if (ball.number === 0 && Math.max(Math.abs(lx), Math.abs(ly), Math.abs(lz)) > 0.98) {
        base = [215, 35, 35];
      }

      const diff = u * BALL_LX + v * BALL_LY + z * BALL_LZ;
      const shade = 0.34 + 0.82 * (diff > 0 ? diff : 0);
      const spec = 0;
      const rr = Math.sqrt(r2);
      const alpha = rr > 0.93 ? Math.max(0, (1 - rr) / 0.07) : 1;

      const i = (y * res + x) * 4;
      const sr = base[0] * shade + spec;
      const sg = base[1] * shade + spec;
      const sb = base[2] * shade + spec;
      data[i] = sr > 255 ? 255 : sr;
      data[i + 1] = sg > 255 ? 255 : sg;
      data[i + 2] = sb > 255 ? 255 : sb;
      data[i + 3] = alpha * 255;
    }
  }
  c.putImageData(img, 0, 0);
  sprite.key = key;
  return sprite;
}

function drawBallNumber(ctx, ball, cx, cy, radiusPx) {
  if (ball.number === 0) return;
  const m = ball.rot;
  const pz = m[8];
  if (pz < 0.22) return;
  const alpha = Math.min(1, (pz - 0.22) / 0.26);
  const twoDigits = ball.number > 9;

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radiusPx * 0.97, 0, Math.PI * 2);
  ctx.clip();
  ctx.globalAlpha = alpha;
  ctx.translate(cx + m[2] * radiusPx, cy + m[5] * radiusPx);
  ctx.transform(m[0], m[3], m[1], m[4], 0, 0);
  ctx.fillStyle = "#141414";
  ctx.font = "700 " + radiusPx * (twoDigits ? 0.5 : 0.62) + "px Outfit, ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(ball.number), 0, radiusPx * 0.02);
  ctx.restore();
}

function drawGloss(ctx, x, y, r) {
  const spot = (dx, dy, size, color) => {
    const g = ctx.createRadialGradient(x + dx * r, y + dy * r, 0, x + dx * r, y + dy * r, size * r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.98, 0, Math.PI * 2);
    ctx.fill();
  };
  spot(-0.35, -0.42, 0.75, "rgba(255,255,255,0.4)");
  spot(-0.36, -0.44, 0.24, "rgba(255,255,255,1)");
  spot(0.3, 0.82, 0.6, "rgba(150,255,170,0.28)");
}

// Lighting does not rotate with the ball. Rasterize it once rather than
// allocating four radial gradients per ball on every rendered frame.
var ballDecorations = null;
function getBallDecorations() {
  if (ballDecorations) return ballDecorations;
  const gloss = document.createElement("canvas");
  gloss.width = gloss.height = 64;
  const gc = gloss.getContext("2d");
  if (!gc) throw new Error("Unable to create gloss texture");
  drawGloss(gc, 32, 32, 32);

  const shadow = document.createElement("canvas");
  shadow.width = shadow.height = 64;
  const sc = shadow.getContext("2d");
  if (!sc) throw new Error("Unable to create shadow texture");
  const g = sc.createRadialGradient(32, 32, 32 * 0.3 / 1.25, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,0.5)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  sc.fillStyle = g;
  sc.fillRect(0, 0, 64, 64);
  ballDecorations = { gloss: gloss, shadow: shadow };
  return ballDecorations;
}

function drawBall(ctx, b, x, y, r, textureRadius) {
  ctx.drawImage(ballTexture(b, textureRadius).canvas, x - r, y - r, r * 2, r * 2);
  drawBallNumber(ctx, b, x, y, r);
  ctx.drawImage(getBallDecorations().gloss, x - r, y - r, r * 2, r * 2);
}

function drawBalls(ctx, balls, X, Y, S) {
  const r = S(BALL_R);
  const now = performance.now();
  const shadow = getBallDecorations().shadow;

  balls.forEach((b) => {
    if (!b.active) return;
    const x = X(b.x) + r * 0.25;
    const y = Y(b.y) + r * 0.4;
    const sr = r * 1.25;
    ctx.drawImage(shadow, x - sr, y - sr, sr * 2, sr * 2);
  });

  balls.forEach((b) => {
    if (b.active) {
      drawBall(ctx, b, X(b.x), Y(b.y), r, r);
      return;
    }
    if (!b.drop) return;
    const t = (now - b.drop.at) / 280;
    if (t >= 1) return;
    const x = b.drop.x + (b.drop.px - b.drop.x) * t;
    const y = b.drop.y + (b.drop.py - b.drop.y) * t;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    drawBall(ctx, b, X(x), Y(y), r * (1 - 0.45 * t), r);
    ctx.restore();
  });
}
`;