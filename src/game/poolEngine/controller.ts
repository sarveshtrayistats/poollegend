// Source: hooks/usePoolGame.js and components/game/PoolTable.jsx. React removed.
export const POOL_CONTROLLER_SRC = String.raw`
var SHOT_CLOCK = 30;

function clampAim(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isFreeSpot(x, y, balls, except) {
  for (var i = 0; i < POCKETS.length; i += 1) {
    var pocket = POCKETS[i];
    if (Math.hypot(x - pocket.x, y - pocket.y) < POCKET_R + BALL_R) return false;
  }
  for (var j = 0; j < balls.length; j += 1) {
    var ball = balls[j];
    if (!ball.active || ball === except || ball.number === 0) continue;
    if (Math.hypot(x - ball.x, y - ball.y) < BALL_R * 2.2) return false;
  }
  return true;
}

function buildView(game) {
  return {
    turn: game.turn,
    phase: game.phase,
    open: game.open,
    groups: game.groups,
    winner: game.winner,
    message: game.message,
    tone: game.messageTone,
    detail: game.messageDetail,
    ballInHand: game.ballInHand,
    playerBalls: remainingOf(game.world.balls, game.groups.player || "solids"),
    botBalls: remainingOf(game.world.balls, game.groups.bot || "stripes"),
  };
}

var poolGame = null;
var poolLevel = null;
var aim = { angle: -Math.PI / 2, power: 0, guide: true, spin: { x: 0, y: 0 } };
var clock = SHOT_CLOCK;
var shownClock = SHOT_CLOCK;
var timers = [];
var acc = 0;
var touch = null;
var matchEnded = false;
var shotCount = 0;
var foulCount = 0;
var paused = false;
var lastView = null;
var shotTime = 0;

// Keep graphics work bounded on mobile GPUs (including Android emulators).
const DRAW_INTERVAL = 1000 / 30;
const MAX_PHYSICS_STEPS = 15;
const MAX_CANVAS_PIXELS = 1000000;
var renderDirty = true;
var lastHeartbeat = -Infinity;
var lastSlowFrame = -Infinity;
var appSuspended = false;
var pageHidden = false;
var engineFaulted = false;
var frameId = null;
var wakeLoop = function () {};

function isInactive() {
  return paused || appSuspended || pageHidden || engineFaulted;
}

function stopLoop() {
  if (frameId !== null) cancelAnimationFrame(frameId);
  frameId = null;
  clearTimers();
  touch = null;
  if (poolGame && poolGame.phase === "aim" && poolGame.turn === "player") aim.power = 0;
}

function syncActivity(wasInactive) {
  if (isInactive()) {
    stopLoop();
  } else if (wasInactive) {
    if (poolGame && poolGame.phase === "aim" && poolGame.turn === "bot") startBotTurn();
    wakeLoop();
  }
}

function suspendGame(value) {
  const wasInactive = isInactive();
  appSuspended = Boolean(value);
  syncActivity(wasInactive);
}

// A broken canvas must not throw/post a bridge message 30-120 times per second.
function failEngine(error) {
  if (engineFaulted) return;
  engineFaulted = true;
  stopLoop();
  postToNative({ type: "error", fatal: true, message: String(error && error.message ? error.message : error) });
}

function clearTimers() {
  timers.forEach((id) => clearTimeout(id));
  timers = [];
}

function publish(repaint = true) {
  if (!poolGame) return;
  if (repaint) renderDirty = true;
  lastView = buildView(poolGame);
  if (typeof postToNative === "function") {
    postToNative({
      type: "state",
      state: {
        turn: lastView.turn,
        phase: lastView.phase,
        groups: lastView.groups,
        playerBalls: lastView.playerBalls,
        botBalls: lastView.botBalls,
        message: lastView.message,
        tone: lastView.tone,
        detail: lastView.detail,
        ballInHand: lastView.ballInHand,
        winner: lastView.winner,
        clock: clock,
        clockMax: SHOT_CLOCK,
        spin: aim.spin,
        guideOn: aim.guide,
      },
    });
  }
}

function resetClock() {
  clock = SHOT_CLOCK;
  shownClock = SHOT_CLOCK;
}

function executeShot(angle, powerValue) {
  try {
    executeShotUnsafe(angle, powerValue);
  } catch (e) {
    postToNative({ type: "error", message: "Shot start: " + String(e && e.message ? e.message : e) });
    if (poolGame) {
      poolGame.phase = "aim";
      poolGame.canMove = true;
      poolGame.ballInHand = false;
      aim.power = 0;
      aim.strike = null;
      resetClock();
      publish();
    }
  }
}

function executeShotUnsafe(angle, powerValue) {
  const game = poolGame;
  if (isInactive() || !game || game.phase !== "aim") return;
  if (game.turn === "bot") aim.spin = { x: 0, y: 0 };
  const own = game.groups[game.turn] || null;
  game.world.events = freshEvents();
  game.world.events.onEight = own ? remainingOf(game.world.balls, own).length === 0 : false;
  aim.angle = angle;
  aim.power = powerValue;
  aim.strike = 0;
  game.phase = "striking";
  game.ballInHand = false;
  game.canMove = false;
  publish();
}

function autoPlaceCue() {
  const game = poolGame;
  const cue = cueBall(game.world);
  if (!cue) return;
  const spots = [
    { x: PLAY_W / 2, y: PLAY_H * 0.72 },
    { x: PLAY_W / 2, y: PLAY_H * 0.6 },
    { x: PLAY_W * 0.3, y: PLAY_H * 0.72 },
    { x: PLAY_W * 0.7, y: PLAY_H * 0.72 },
    { x: PLAY_W / 2, y: PLAY_H * 0.85 },
  ];
  if (game.kitchen) spots.unshift({ x: PLAY_W / 2, y: PLAY_H * 0.8 }, { x: PLAY_W * 0.25, y: PLAY_H * 0.8 });
  const spot = spots.find((s) => isFreeSpot(s.x, s.y, game.world.balls, cue)) || spots[0];
  cue.x = spot.x;
  cue.y = spot.y;
  cue.vx = 0;
  cue.vy = 0;
  cue.active = true;
}

function aimPlayerAtTarget() {
  const game = poolGame;
  const cue = cueBall(game.world);
  if (!cue) return;
  const own = game.groups.player;
  const onEight = own ? remainingOf(game.world.balls, own).length === 0 : false;
  let targets = game.world.balls.filter((b) => b.active && b.number !== 0 && b.number !== 8);
  if (own) {
    targets = onEight
      ? game.world.balls.filter((b) => b.active && b.number === 8)
      : targets.filter((b) => groupOf(b.number) === own);
  }
  if (!targets.length) return;
  let best = null;
  targets.forEach((ball) => {
    const d = Math.hypot(ball.x - cue.x, ball.y - cue.y);
    if (!best || d < best.d) best = { ball: ball, d: d };
  });
  aim.angle = Math.atan2(best.ball.y - cue.y, best.ball.x - cue.x);
}

function startBotTurn() {
  clearTimers();
  const game = poolGame;
  if (isInactive() || !game || game.turn !== "bot" || game.phase !== "aim") return;
  if (game.ballInHand) autoPlaceCue();
  renderDirty = true;
  timers.push(
    setTimeout(() => {
      if (isInactive() || poolGame !== game || game.turn !== "bot" || game.phase !== "aim") return;
      try {
        const shot = chooseShot(game, poolLevel.id);
        aim.angle = shot.angle;
        const power = game.stage === "break" ? 1 : shot.power;
        aim.power = power;
        renderDirty = true;
        timers.push(setTimeout(() => {
          if (!isInactive() && poolGame === game && game.turn === "bot") executeShot(shot.angle, power);
        }, 950));
      } catch (e) {
        failEngine(e);
      }
    }, 800)
  );
}

function finishShot() {
  try {
    finishShotUnsafe();
  } catch (e) {
    postToNative({ type: "error", message: "Shot end: " + String(e && e.message ? e.message : e) });
    if (poolGame) {
      poolGame.phase = "aim";
      poolGame.turn = "player";
      poolGame.canMove = true;
      poolGame.ballInHand = false;
      resetClock();
      aimPlayerAtTarget();
      publish();
    }
  }
}

function finishShotUnsafe() {
  const game = poolGame;
  const patch = resolveShot(game, game.world.events);
  shotCount += 1;
  if (game.ballInHand || game.messageTone === "bad") foulCount += 1;
  Object.assign(game, patch);
  if (game.winner && !matchEnded) {
    matchEnded = true;
    const base = { level: poolLevel.id, shots: shotCount, fouls: foulCount };
    if (game.winner === "player") {
      postToNative({
        type: "levelComplete",
        ...base,
        botRemaining: remainingOf(game.world.balls, game.groups.bot || "stripes").length,
      });
    } else {
      postToNative({ type: "gameOver", ...base, reason: game.messageDetail });
    }
  }
  if (game.stage === "break") game.kitchen = true;
  game.canMove = game.ballInHand || game.stage === "break";
  aim.power = 0;
  aim.spin = { x: 0, y: 0 };
  const cue = cueBall(game.world);
  if (cue && !cue.active) autoPlaceCue();
  game.world.events = freshEvents();
  if (game.winner) game.phase = "over";
  resetClock();
  publish();
  if (game.phase === "over") return;
  if (game.turn === "bot") startBotTurn();
  else aimPlayerAtTarget();
}

function timeOut() {
  Object.assign(poolGame, {
    turn: "bot", ballInHand: true, kitchen: false, messageTone: "bad",
    message: "Time's up!", canMove: true, messageDetail: "Foul: ball in hand to your opponent",
  });
  publish();
  startBotTurn();
}

function step(dt) {
  const game = poolGame;
  if (!game) return;
  if (isInactive()) return;
  if (game.phase === "striking") {
    aim.strike = Math.min(1, aim.strike + dt / 0.14);
    if (aim.strike === 1) {
      const cue = cueBall(game.world);
      const speed = 48 + aim.power * 200;
      cue.vx = Math.cos(aim.angle) * speed;
      cue.vy = Math.sin(aim.angle) * speed;
      const hit = aim.spin || { x: 0, y: 0 };
      const FOLLOW_DRAW = 0.7;
      const SIDE_SPIN = 1.1;
      cue.rx = cue.vx * -hit.y * FOLLOW_DRAW;
      cue.ry = cue.vy * -hit.y * FOLLOW_DRAW;
      cue.side = hit.x * speed * SIDE_SPIN;
      aim.strike = null;
      acc = 0;
      shotTime = 0;
      game.phase = "shooting";
      publish();
    }
    return;
  }
  if (game.phase === "shooting") {
    shotTime += dt;
    acc = Math.min(acc + dt, MAX_PHYSICS_STEPS * FIXED_DT);
    let guard = 0;
    while (acc >= FIXED_DT && guard < MAX_PHYSICS_STEPS) {
      advance(game.world, FIXED_DT);
      acc -= FIXED_DT;
      guard += 1;
      if (!isMoving(game.world)) break;
    }
    if (!isMoving(game.world) || shotTime > 15) {
      acc = 0;
      shotTime = 0;
      for (const b of game.world.balls) {
        if (b.active) stopBall(b);
      }
      finishShot();
    }
    return;
  }
  if (game.phase === "aim" && game.turn === "player" && !game.ballInHand) {
    clock -= dt;
    const shown = Math.max(0, Math.ceil(clock));
    if (shown !== shownClock) {
      shownClock = shown;
      publish(false);
    }
    if (clock <= 0) {
      resetClock();
      timeOut();
    }
  }
}

function onPointer(x, y, type) {
  const game = poolGame;
  if (isInactive() || !game || game.phase !== "aim" || game.turn !== "player") return;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const cue = cueBall(game.world);
  if (type === "down") {
    const onBall = Math.hypot(x - cue.x, y - cue.y) < BALL_R * 2.5;
    touch = { x: x, y: y, onBall: onBall, moved: false };
  }
  if (!touch) return;
  if (Math.hypot(x - touch.x, y - touch.y) > 1) touch.moved = true;
  if (type === "up") {
    if (touch.onBall && !touch.moved && game.canMove) {
      game.ballInHand = !game.ballInHand;
      publish();
    }
    touch = null;
  } else if (game.ballInHand) {
    if (!touch.onBall || !touch.moved) return;
    const nx = clampAim(x, BALL_R + 0.1, PLAY_W - BALL_R - 0.1);
    const ny = clampAim(y, game.kitchen ? HEAD_STRING_Y : BALL_R + 0.1, PLAY_H - BALL_R - 0.1);
    if (isFreeSpot(nx, ny, game.world.balls, cue)) {
      cue.x = nx;
      cue.y = ny;
      renderDirty = true;
    }
  } else if (!touch.onBall) {
    aim.angle = Math.atan2(y - cue.y, x - cue.x);
    renderDirty = true;
  }
}

function canPlayerAim() {
  return !isInactive() && poolGame && poolGame.phase === "aim" && poolGame.turn === "player";
}

function releaseShot(cancelled) {
  if (!canPlayerAim()) return;
  const game = poolGame;
  if (!cancelled && aim.power >= 0.05 && game.turn === "player" && !game.ballInHand) {
    executeShot(aim.angle, aim.power);
  } else {
    aim.power = 0;
    publish();
  }
}

function nudgeAim(delta) {
  if (!canPlayerAim() || !Number.isFinite(delta)) return;
  aim.angle += delta;
  renderDirty = true;
}

function setPowerValue(value) {
  if (!canPlayerAim() || !Number.isFinite(value)) return;
  aim.power = clampAim(value, 0, 1);
  renderDirty = true;
}

function setSpinValue(value) {
  if (!canPlayerAim() || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return;
  const length = Math.max(1, Math.hypot(value.x, value.y));
  aim.spin = { x: value.x / length, y: value.y / length };
  publish();
}

function toggleGuide() {
  if (!poolGame || isInactive() || poolGame.phase === "over") return;
  aim.guide = !aim.guide;
  publish();
}

function restartGame() {
  if (poolLevel) startMatch(poolLevel.id);
}

function startMatch(levelId) {
  if (engineFaulted) return;
  clearTimers();
  paused = false;
  matchEnded = false;
  shotCount = 0;
  foulCount = 0;
  poolLevel = levelById(levelId);
  poolGame = createGame(poolLevel.name);
  aim.angle = -Math.PI / 2;
  aim.power = 0;
  aim.spin = { x: 0, y: 0 };
  aim.strike = 0;
  acc = 0;
  shotTime = 0;
  touch = null;
  resetClock();
  publish();
  wakeLoop();
}

function scene() {
  const game = poolGame;
  return {
    balls: game.world.balls,
    aim: aim,
    guide: aim.guide && game.phase === "aim" && !game.ballInHand,
    moving: game.phase === "aim" && game.turn === "player" && game.ballInHand,
    showCue: game.phase === "striking" || (game.phase === "aim" && game.turn === "player" && !game.ballInHand),
    canHit: (n) => {
      if (game.turn !== "player" || game.stage === "break") return true;
      const own = game.groups.player;
      if (!own) return n !== 8;
      return remainingOf(game.world.balls, own).length === 0 ? n === 8 : groupOf(n) === own;
    },
  };
}

function setupCanvas() {
  const host = document.getElementById("pool-host");
  if (!host) throw new Error("Pool canvas host is missing");
  const canvas = document.createElement("canvas");
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to create the pool canvas");
  let layout = null;

  function resize() {
    const w = host.clientWidth;
    const h = host.clientHeight;
    // Android can report a zero-sized view briefly during navigation.
    if (!(w > 0 && h > 0)) {
      layout = null;
      return;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(MAX_CANVAS_PIXELS / (w * h)));
    if (layout && layout.cw === w && layout.ch === h && layout.dpr === dpr) return;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    layout = computeLayout(w, h, dpr);
    renderDirty = true;
  }
  resize();
  window.addEventListener("resize", () => {
    try { resize(); } catch (e) { failEngine(e); }
  });
  canvas.addEventListener("contextlost", () => failEngine(new Error("Canvas context lost")));

  function toTable(event) {
    if (!layout || !layout.scale) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left - layout.ox) / layout.scale - RAIL,
      y: (event.clientY - rect.top - layout.oy) / layout.scale - RAIL,
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    const p = toTable(e);
    if (!p) return;
    onPointer(p.x, p.y, "down");
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!touch) return;
    const p = toTable(e);
    if (p) onPointer(p.x, p.y, "move");
  });
  canvas.addEventListener("pointerup", (e) => {
    const p = toTable(e);
    if (touch && p) onPointer(p.x, p.y, "up");
    touch = null;
  });
  canvas.addEventListener("pointercancel", () => { touch = null; });

  let last = null;
  let lastDraw = -Infinity;
  let wasAnimating = false;
  function schedule() {
    if (frameId === null && poolGame && !isInactive()) frameId = requestAnimationFrame(loop);
  }
  wakeLoop = function () {
    if (frameId !== null || isInactive()) return;
    last = null; // Never catch up time spent in the background.
    lastDraw = -Infinity;
    renderDirty = true;
    schedule();
  };

  function loop(now) {
    frameId = null;
    if (isInactive() || !poolGame) return;
    try {
      const elapsed = last === null ? 0 : Math.max(0, now - last);
      const dt = Math.min(0.05, elapsed / 1000);
      last = now;
      if (layout) {
        step(dt);
        const animating = poolGame.phase === "striking" || poolGame.phase === "shooting" ||
          poolGame.world.balls.some((b) => !b.active && b.drop && now - b.drop.at < 280);
        // Redraw the last animation frame as well, so no pocketed ball is left on screen.
        if (wasAnimating && !animating) renderDirty = true;
        wasAnimating = animating;
        if ((renderDirty || animating) && now - lastDraw >= DRAW_INTERVAL - 1) {
          ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
          drawScene(ctx, layout, scene());
          renderDirty = false;
          lastDraw = now;
        }
      }
      // Low-rate diagnostics cross the WebView boundary; no per-frame logging.
      if (now - lastHeartbeat >= 2000) {
        lastHeartbeat = now;
        postToNative({ type: "heartbeat" });
      }
      if (elapsed > 100 && now - lastSlowFrame >= 10000) {
        lastSlowFrame = now;
        postToNative({ type: "diagnostic", message: "Slow frame: " + Math.round(elapsed) +
          "ms, phase=" + poolGame.phase + ", canvas=" + canvas.width + "x" + canvas.height });
      }
    } catch (e) {
      failEngine(e);
      return;
    }
    if (poolGame.phase !== "over" || wasAnimating || renderDirty) schedule();
  }

  function updateVisibility(hidden) {
    const wasInactive = isInactive();
    pageHidden = hidden;
    postToNative({ type: "visibility", hidden: hidden });
    syncActivity(wasInactive);
  }

  pageHidden = document.hidden;
  document.addEventListener("visibilitychange", () => updateVisibility(document.hidden));
  window.addEventListener("pagehide", () => updateVisibility(true));
  window.addEventListener("pageshow", () => updateVisibility(document.hidden));
}

function pauseGame() {
  const wasInactive = isInactive();
  paused = true;
  syncActivity(wasInactive);
}

function resumeGame() {
  const wasInactive = isInactive();
  paused = false;
  syncActivity(wasInactive);
}
`;
