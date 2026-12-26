// Source: rendering/table.js. Imports removed; constants come from the constants chunk.
export const POOL_TABLE_SRC = String.raw`
function drawTable(ctx, X, Y, S) {
  drawFrame(ctx, X, Y, S);
  drawFelt(ctx, X, Y, S);
  drawCushion(ctx, X, Y, S);
  drawDiamonds(ctx, X, Y, S);
  drawPockets(ctx, X, Y, S);
}

function drawFrame(ctx, X, Y, S) {
  const x0 = X(0) - S(RAIL);
  const y0 = Y(0) - S(RAIL);
  const w = S(FRAME_W);
  const h = S(FRAME_H);
  const r = S(3.9);

  // Cast shadow onto the stage.
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.72)";
  ctx.shadowBlur = S(5.2);
  ctx.shadowOffsetY = S(1.9);
  roundRect(ctx, x0, y0, w, h, r);
  ctx.fillStyle = "#3a170c";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, x0, y0, w, h, r);
  ctx.clip();

  // Warm reddish-brown body, lit from the top-left.
  const body = ctx.createLinearGradient(x0, y0, x0 + w * 0.75, y0 + h);
  body.addColorStop(0, "#95441f");
  body.addColorStop(0.16, "#8a3a1b");
  body.addColorStop(0.42, "#7c2f16");
  body.addColorStop(0.62, "#86381a");
  body.addColorStop(0.84, "#6d2712");
  body.addColorStop(1, "#5c2010");
  ctx.fillStyle = body;
  ctx.fillRect(x0, y0, w, h);

  // Grain running along each rail.
  const grain = (color, alpha, width) => {
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = Math.max(0.6, S(width));
  };
  for (let i = 0; i < 46; i += 1) {
    const gy = y0 + (h * (i + 0.5)) / 46;
    grain(i % 3 === 0 ? "#d99567" : "#2b0d04", i % 3 === 0 ? 0.09 : 0.11, 0.16);
    ctx.beginPath();
    ctx.moveTo(x0, gy);
    ctx.bezierCurveTo(x0 + w * 0.3, gy + S(0.75), x0 + w * 0.7, gy - S(0.7), x0 + w, gy);
    ctx.stroke();
  }
  for (let i = 0; i < 16; i += 1) {
    const gx = x0 + (w * (i + 0.5)) / 16;
    grain(i % 4 === 0 ? "#d99567" : "#2b0d04", i % 4 === 0 ? 0.06 : 0.08, 0.14);
    ctx.beginPath();
    ctx.moveTo(gx, y0);
    ctx.bezierCurveTo(gx + S(0.6), y0 + h * 0.32, gx - S(0.6), y0 + h * 0.7, gx, y0 + h);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Light bevel along the top-left, dark falloff bottom-right.
  const sheen = ctx.createLinearGradient(x0, y0, x0 + w * 0.35, y0 + h * 0.35);
  sheen.addColorStop(0, "rgba(255,206,160,0.22)");
  sheen.addColorStop(1, "rgba(255,206,160,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(x0, y0, w, h);
  ctx.restore();

  // Outer dark rim + inner lit bevel.
  ctx.save();
  roundRect(ctx, x0 + S(0.1), y0 + S(0.1), w - S(0.2), h - S(0.2), r);
  ctx.strokeStyle = "rgba(0,0,0,0.42)";
  ctx.lineWidth = Math.max(1, S(0.26));
  ctx.stroke();
  roundRect(ctx, x0 + S(0.42), y0 + S(0.42), w - S(0.84), h - S(0.84), r * 0.85);
  ctx.strokeStyle = "rgba(255,198,152,0.22)";
  ctx.lineWidth = Math.max(1, S(0.2));
  ctx.stroke();
  ctx.restore();
}

function drawFelt(ctx, X, Y, S) {
  const x = X(0);
  const y = Y(0);
  const w = S(PLAY_W);
  const h = S(PLAY_H);
  const pad = S(CUSHION);

  const g = ctx.createRadialGradient(
    x + w / 2,
    y + h * 0.42,
    S(4),
    x + w / 2,
    y + h / 2,
    S(PLAY_H * 0.94)
  );
  g.addColorStop(0, "#35b552");
  g.addColorStop(0.45, "#269f42");
  g.addColorStop(0.8, "#1d8a37");
  g.addColorStop(1, "#187b2f");

  ctx.save();
  ctx.beginPath();
  addRoundRect(ctx, x - pad, y - pad, w + pad * 2, h + pad * 2, S(0.4));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();

  // Woven cloth texture.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.globalAlpha = 0.014;
  ctx.strokeStyle = "#eafff0";
  ctx.lineWidth = Math.max(1, S(0.07));
  const step = S(2.6);
  for (let i = -h; i < w + h; i += step) {
    ctx.beginPath();
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + h, y + h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + i, y + h);
    ctx.lineTo(x + i + h, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Head string.
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = Math.max(1, S(0.07));
  ctx.beginPath();
  ctx.moveTo(x, Y(HEAD_STRING_Y));
  ctx.lineTo(x + w, Y(HEAD_STRING_Y));
  ctx.stroke();
  ctx.restore();

  // Soft shadow cast by the cushions onto the cloth.
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  for (let i = 0; i < 4; i += 1) {
    const inset = S(0.18 + i * 0.52);
    ctx.strokeStyle = "rgba(3,42,14," + (0.15 - i * 0.033) + ")";
    ctx.lineWidth = S(1.15);
    ctx.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2);
  }
  ctx.restore();
}

function drawCushion(ctx, X, Y, S) {
  const C = CUSHION;
  const W = PLAY_W;
  const M = PLAY_H / 2;

  // One cushion, drawn along the top edge: x runs along the rail, y goes into the wood.
  // c = gap at a corner pocket, s = gap at a middle pocket.
  const corner = { nose: 3.9, bend: 2.7, back: 2 };
  const side = { nose: 3.4, bend: 2.5, back: 2.4 };

  const piece = (ox, oy, angle, length, a, b) => {
    ctx.save();
    ctx.translate(X(ox), Y(oy));
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(S(a.back), -S(C));
    ctx.quadraticCurveTo(S(a.bend), -S(0.1), S(a.nose), 0);
    ctx.lineTo(S(length - b.nose), 0);
    ctx.quadraticCurveTo(S(length - b.bend), -S(0.1), S(length - b.back), -S(C));
    ctx.closePath();
    ctx.fillStyle = "#14692c";
    ctx.fill();
    ctx.lineWidth = Math.max(1, S(0.22));
    ctx.strokeStyle = "rgba(130,220,145,0.6)";
    ctx.stroke();
    ctx.restore();
  };

  piece(0, 0, 0, W, corner, corner); // top
  piece(W, PLAY_H, Math.PI, W, corner, corner); // bottom
  piece(W, 0, Math.PI / 2, M, corner, side); // right, upper
  piece(W, M, Math.PI / 2, M, side, corner); // right, lower
  piece(0, PLAY_H, -Math.PI / 2, M, corner, side); // left, lower
  piece(0, M, -Math.PI / 2, M, side, corner); // left, upper
}

function drawDiamonds(ctx, X, Y, S) {
  const r = Math.max(1.1, S(0.3));
  const cx = S(RAIL / 2);
  ctx.save();
  ctx.fillStyle = "rgba(255,250,240,0.82)";
  [12.5, 25, 37.5, 62.5, 75, 87.5].forEach((t) => {
    [0, PLAY_W].forEach((x) => {
      const px = X(x) + (x === 0 ? -cx : cx);
      ctx.beginPath();
      ctx.arc(px, Y(t), r, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  [12.5, 25, 37.5].forEach((t) => {
    [0, PLAY_H].forEach((y) => {
      const py = Y(y) + (y === 0 ? -cx : cx);
      ctx.beginPath();
      ctx.arc(X(t), py, r, 0, Math.PI * 2);
      ctx.fill();
    });
  });
  ctx.restore();
}

function metal(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.35, "#b9c2cc");
  g.addColorStop(0.65, "#eef2f5");
  g.addColorStop(1, "#737c87");
  return g;
}

// U-shaped pocket. angle points from the table out toward the wood.
function uHole(ctx, angle, halfWidth, depth, mouth, S) {
  const w = S(halfWidth);
  const end = S(depth - halfWidth);
  const m = S(mouth);

  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(-m, -w);
  ctx.lineTo(end, -w);
  ctx.arc(end, 0, w, -Math.PI / 2, Math.PI / 2); // rounded bottom of the U
  ctx.lineTo(-m, w);
  ctx.quadraticCurveTo(-m - w * 0.8, 0, -m, -w); // rounded edge facing the table
  ctx.closePath();
  ctx.fillStyle = "#030303";
  ctx.fill();
  ctx.lineWidth = Math.max(1, S(0.18));
  ctx.strokeStyle = "rgba(0,0,0,0.7)";
  ctx.stroke();
  ctx.restore();
}

function drawCornerPocket(ctx, x, y, sx, sy, S) {
  const R = S(RAIL);
  const C = S(CUSHION);
  const L = S(3.8);
  const bend = S(4.2);
  const tip = S(1);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);

  // Curved metal cap with rounded ends.
  ctx.beginPath();
  ctx.moveTo(-R, L);
  ctx.lineTo(-R, -R + bend);
  ctx.quadraticCurveTo(-R, -R, -R + bend, -R);
  ctx.lineTo(L, -R);
  ctx.bezierCurveTo(L + tip, -R, L + tip, -C, L, -C);
  ctx.lineTo(S(1), -C);
  ctx.lineTo(-C, S(1));
  ctx.lineTo(-C, L);
  ctx.bezierCurveTo(-C, L + tip, -R, L + tip, -R, L);
  ctx.closePath();
  ctx.fillStyle = metal(ctx, -R, -R, L, L);
  ctx.fill();
  ctx.lineWidth = Math.max(1, S(0.15));
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.stroke();

  uHole(ctx, -Math.PI * 0.75, 2.5, 4.3, 1.2, S);
  ctx.restore();
}

function drawSidePocket(ctx, x, y, sx, S) {
  const C = S(CUSHION);
  const r = S(3.55);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, 1);

  // Half-circle cap bulging into the wood.
  ctx.beginPath();
  ctx.arc(-C, 0, r, Math.PI / 2, Math.PI * 1.5);
  ctx.closePath();
  ctx.fillStyle = metal(ctx, -C - r, -r, -C, r);
  ctx.fill();
  ctx.lineWidth = Math.max(1, S(0.15));
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.stroke();

  uHole(ctx, Math.PI, 2.4, 4.4, 0.6, S);
  ctx.restore();
}

function drawPockets(ctx, X, Y, S) {
  drawCornerPocket(ctx, X(0), Y(0), 1, 1, S);
  drawCornerPocket(ctx, X(PLAY_W), Y(0), -1, 1, S);
  drawCornerPocket(ctx, X(0), Y(PLAY_H), 1, -1, S);
  drawCornerPocket(ctx, X(PLAY_W), Y(PLAY_H), -1, -1, S);
  drawSidePocket(ctx, X(0), Y(PLAY_H / 2), 1, S);
  drawSidePocket(ctx, X(PLAY_W), Y(PLAY_H / 2), -1, S);
}
`;