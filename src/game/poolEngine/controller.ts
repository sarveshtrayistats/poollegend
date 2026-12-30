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

function clearTimers() {
  timers.forEach((id) => clearTimeout(id));
  timers = [];
}

function publish() {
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
  if (!game || game.phase !== "aim") return;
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
  if (game.ballInHand) autoPlaceCue();
  timers.push(
    setTimeout(() => {
      const shot = chooseShot(poolGame, poolLevel.id);
      aim.angle = shot.angle;
      const power = poolGame.stage === "break" ? 1 : shot.power;
      aim.power = power;
      timers.push(setTimeout(() => executeShot(shot.angle, power), 950));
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
  if (paused) return;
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
    }
    return;
  }
  if (game.phase === "shooting") {
    shotTime += dt;
    acc = Math.min(acc + dt, 0.2);
    let guard = 0;
    while (acc >= FIXED_DT && guard < 90) {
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
      publish();
    }
    if (clock <= 0) {
      resetClock();
      timeOut();
    }
  }
}

function onPointer(x, y, type) {
  const game = poolGame;
  if (!game || game.phase !== "aim" || game.turn !== "player") return;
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
    }
  } else if (!touch.onBall) {
    aim.angle = Math.atan2(y - cue.y, x - cue.x);
  }
}

function releaseShot(cancelled) {
  const game = poolGame;
  if (!cancelled && aim.power >= 0.05 && game.turn === "player" && !game.ballInHand) {
    executeShot(aim.angle, aim.power);
  } else {
    aim.power = 0;
    publish();
  }
}

function nudgeAim(delta) {
  aim.angle += delta;
}

function setPowerValue(value) {
  aim.power = value;
}

function setSpinValue(value) {
  aim.spin = value;
  publish();
}

function toggleGuide() {
  aim.guide = !aim.guide;
  publish();
}

function restartGame() {
  clearTimers();
  paused = false;
  matchEnded = false;
  shotCount = 0;
  foulCount = 0;
  acc = 0;
  touch = null;
  poolGame = createGame(poolLevel.name);
  aim.angle = -Math.PI / 2;
  aim.power = 0.6;
  aim.spin = { x: 0, y: 0 };
  aim.strike = 0;
  resetClock();
  publish();
}

function startMatch(levelId) {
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
  touch = null;
  resetClock();
  publish();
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
  const canvas = document.createElement("canvas");
  host.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

  function resize() {
    const w = Math.max(60, window.innerWidth);
    const h = Math.max(60, window.innerHeight);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  resize();
  window.addEventListener("resize", resize);

  function toTable(event) {
    const rect = canvas.getBoundingClientRect();
    const layout = computeLayout(canvas.clientWidth, canvas.clientHeight, dpr);
    return {
      x: (event.clientX - rect.left - layout.ox) / layout.scale - RAIL,
      y: (event.clientY - rect.top - layout.oy) / layout.scale - RAIL,
    };
  }

  let dragging = false;
  canvas.addEventListener("pointerdown", (e) => {
    const p = toTable(e);
    dragging = true;
    onPointer(p.x, p.y, "down");
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const p = toTable(e);
    onPointer(p.x, p.y, "move");
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!dragging) return;
    dragging = false;
    const p = toTable(e);
    onPointer(p.x, p.y, "up");
  });
  canvas.addEventListener("pointercancel", () => {
    dragging = false;
  });

  let last = performance.now();
  function loop(now) {
    try {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      step(dt);
      const layout = computeLayout(canvas.clientWidth, canvas.clientHeight, dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (poolGame) drawScene(ctx, layout, scene());
    } catch (e) {
      postToNative({ type: "error", message: String(e && e.message ? e.message : e) });
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

function pauseGame() {
  if (paused) return;
  paused = true;
  clearTimers();
}

function resumeGame() {
  if (!paused) return;
  paused = false;
  if (poolGame && poolGame.phase === "aim" && poolGame.turn === "bot") startBotTurn();
}
`;