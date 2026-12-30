// Source: rendering/render.js. Imports removed; the drawing functions come from earlier chunks.
export const POOL_RENDER_SRC = String.raw`
function computeLayout(cw, ch, dpr) {
  if (dpr === undefined) dpr = 1;
  const scale = Math.min(cw / FRAME_W, ch / FRAME_H);
  return { cw: cw, ch: ch, dpr: dpr, scale: scale, ox: (cw - FRAME_W * scale) / 2, oy: (ch - FRAME_H * scale) / 2 };
}

function drawScene(ctx, layout, scene) {
  const cw = layout.cw;
  const ch = layout.ch;
  const scale = layout.scale;
  const ox = layout.ox;
  const oy = layout.oy;
  const X = (x) => ox + (RAIL + x) * scale;
  const Y = (y) => oy + (RAIL + y) * scale;
  const S = (v) => v * scale;

  ctx.clearRect(0, 0, cw, ch);
  ctx.drawImage(getTableLayer(layout), 0, 0, cw, ch);
  drawBalls(ctx, scene.balls, X, Y, S);
  if (scene.guide) drawAim(ctx, scene, X, Y, S);
  if (scene.showCue) drawCue(ctx, scene, X, Y, S);
  const cue = scene.balls.find((b) => b.number === 0);
  if (scene.moving && cue) {
    ctx.save();
    ctx.setLineDash([S(0.8), S(0.6)]);
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(X(cue.x), Y(cue.y), S(2.4), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

// The table never changes between frames, so it is painted once per size.
var tableCache = null;

function getTableLayer(layout) {
  const key = layout.cw + "x" + layout.ch + "x" + layout.dpr;
  if (tableCache && tableCache.key === key) return tableCache.canvas;

  const canvas = tableCache ? tableCache.canvas : document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(layout.cw * layout.dpr));
  canvas.height = Math.max(1, Math.floor(layout.ch * layout.dpr));
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Unable to create table texture");
  c.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);

  const X = (x) => layout.ox + (RAIL + x) * layout.scale;
  const Y = (y) => layout.oy + (RAIL + y) * layout.scale;
  const S = (v) => v * layout.scale;

  drawTable(c, X, Y, S);
  const lamp = c.createRadialGradient(X(25), Y(42), 0, X(25), Y(42), S(55));
  lamp.addColorStop(0, "rgba(255,248,220,0.17)");
  lamp.addColorStop(1, "rgba(255,248,220,0)");
  c.globalCompositeOperation = "lighter";
  c.fillStyle = lamp;
  c.fillRect(0, 0, layout.cw, layout.ch);
  c.globalCompositeOperation = "source-over";

  tableCache = { key: key, canvas: canvas };
  return canvas;
}
`;