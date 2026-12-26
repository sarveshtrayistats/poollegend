// Source: engine/physics.js. import removed (names come from the constants and spin chunks above it).
export const POOL_PHYSICS_SRC = String.raw`
const PHYS_GAP = BALL_R * 2 + 0.04;
const PHYS_ROW_GAP = PHYS_GAP * Math.sin(Math.PI / 3);

function freshEvents() {
  return {
    firstHit: null,
    pocketed: [],
    cuePocketed: false,
    railHit: false,
    railAfterHit: false,
    railBalls: [],
    onEight: false,
  };
}

function createRack() {
  const balls = [
    {
      number: 0,
      x: CUE_START.x,
      y: CUE_START.y,
      vx: 0,
      vy: 0,
      active: true,
      color: "#ffffff",
      stripe: false,
      rot: identity(),
    },
  ];
  RACK_ROWS.forEach((row, r) => {
    row.forEach((number, i) => {
      balls.push({
        number,
        x: FOOT_SPOT.x + (i - (row.length - 1) / 2) * PHYS_GAP,
        y: FOOT_SPOT.y - r * PHYS_ROW_GAP,
        vx: 0,
        vy: 0,
        active: true,
        color: BALL_COLORS[number],
        stripe: number > 8,
        rot: identity(),
      });
    });
  });
  return balls;
}

function cueBall(world) {
  return world.balls.find((b) => b.number === 0);
}

function isMoving(world) {
  return world.balls.some((b) => b.active && (b.vx || b.vy || b.rx || b.ry));
}

// One fixed simulation step. Callers feed it a constant dt.
function advance(world, dt) {
  const balls = world.balls;

  for (const b of balls) {
    if (!b.active) continue;
    moveOnCloth(b, dt);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }

  for (const b of balls) {
    if (!b.active) continue;
    checkPocket(world, b);
    if (!b.active) continue;
    bounceWalls(world, b);
  }

  collide(world);

  for (const b of balls) {
    if (!b.active) continue;
    checkPocket(world, b);
    if (!b.active) continue;
    if (b.x < -4 || b.x > PLAY_W + 4 || b.y < -4 || b.y > PLAY_H + 4) {
      b.active = false;
      stopBall(b);
      if (b.number === 0) world.events.cuePocketed = true;
      else world.events.pocketed.push(b.number);
    }
  }
}

function moveOnCloth(b, dt) {
  let rx = b.rx || 0;
  let ry = b.ry || 0;
  const sx = b.vx - rx;
  const sy = b.vy - ry;
  const slip = Math.hypot(sx, sy);
  if (slip > 3.5 * SLIDE_FRICTION * dt) {
    const k = (SLIDE_FRICTION * dt) / slip;
    b.vx -= sx * k;
    b.vy -= sy * k;
    rx += sx * k * 2.5;
    ry += sy * k * 2.5;
  } else {
    b.vx -= (sx * 2) / 7;
    b.vy -= (sy * 2) / 7;
    const speed = Math.hypot(b.vx, b.vy);
    const next = speed - (ROLL_FRICTION + ROLL_DRAG * speed) * dt;
    const k = next < STOP_SPEED ? 0 : next / speed;
    b.vx *= k;
    b.vy *= k;
    rx = b.vx;
    ry = b.vy;
  }
  b.rx = rx;
  b.ry = ry;
  const turn = Math.hypot(rx, ry);
  if (turn) b.rot = roll(b.rot, rx, ry, turn * dt, BALL_R);
  if (b.side) {
    // Drawn slower than the real rate so the eye can follow it.
    b.rot = rotate(b.rot, 0, 0, 1, (-b.side * dt * 0.15) / BALL_R);
    b.side = Math.sign(b.side) * Math.max(0, Math.abs(b.side) - 18 * dt);
  }
}

function stopBall(ball) {
  ball.vx = ball.vy = ball.rx = ball.ry = 0;
  ball.side = 0;
}

function checkPocket(world, ball) {
  for (const pocket of POCKETS) {
    if (Math.hypot(ball.x - pocket.x, ball.y - pocket.y) < POCKET_R) {
      ball.active = false;
      stopBall(ball);
      ball.drop = { x: ball.x, y: ball.y, px: pocket.x, py: pocket.y, at: performance.now() };
      if (ball.number === 0) world.events.cuePocketed = true;
      else world.events.pocketed.push(ball.number);
      return;
    }
  }
}

function gapOnLeftRight(y) {
  return y < MOUTH || Math.abs(y - PLAY_H / 2) < MOUTH || y > PLAY_H - MOUTH;
}

function gapOnTopBottom(x) {
  return x < MOUTH || x > PLAY_W - MOUTH;
}

function markRail(world, ball) {
  world.events.railHit = true;
  if (world.events.firstHit !== null) world.events.railAfterHit = true;
  if (!world.events.railBalls.includes(ball.number)) world.events.railBalls.push(ball.number);
}

function bounce(world, b, nx, ny) {
  const impact = Math.abs(b.vx * nx + b.vy * ny);
  if (nx) {
    b.vx = -b.vx * CUSHION_RESTITUTION;
    b.vy *= 0.985;
    b.rx = (b.rx || 0) * -0.4;
  } else {
    b.vy = -b.vy * CUSHION_RESTITUTION;
    b.vx *= 0.985;
    b.ry = (b.ry || 0) * -0.4;
  }
  // Side spin grips the cushion and changes the rebound angle.
  const kick = (b.side || 0) * 0.5 * Math.min(1, impact / 45);
  b.vx += -ny * kick;
  b.vy += nx * kick;
  b.side = (b.side || 0) * 0.6;
  markRail(world, b);
}

function bounceWalls(world, b) {
  if ((b.x < BALL_R || b.x > PLAY_W - BALL_R) && !gapOnLeftRight(b.y)) {
    const nx = b.x < BALL_R ? -1 : 1;
    b.x = nx < 0 ? BALL_R : PLAY_W - BALL_R;
    bounce(world, b, nx, 0);
  }
  if ((b.y < BALL_R || b.y > PLAY_H - BALL_R) && !gapOnTopBottom(b.x)) {
    const ny = b.y < BALL_R ? -1 : 1;
    b.y = ny < 0 ? BALL_R : PLAY_H - BALL_R;
    bounce(world, b, 0, ny);
  }
}

function collide(world) {
  const balls = world.balls;
  for (let i = 0; i < balls.length; i += 1) {
    const a = balls[i];
    if (!a.active) continue;
    for (let j = i + 1; j < balls.length; j += 1) {
      const b = balls[j];
      if (!b.active) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = BALL_R * 2;
      const dist2 = dx * dx + dy * dy;
      if (dist2 >= min * min || dist2 === 0) continue;
      const dist = Math.sqrt(dist2);
      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = min - dist;
      a.x -= nx * overlap * 0.5;
      a.y -= ny * overlap * 0.5;
      b.x += nx * overlap * 0.5;
      b.y += ny * overlap * 0.5;

      const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
      if (vn > 0) continue;
      const impulse = (-(1 + RESTITUTION) / 2) * vn;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;

      capSpeed(a);
      capSpeed(b);

      if (world.events.firstHit === null) {
        if (a.number === 0) world.events.firstHit = b.number;
        else if (b.number === 0) world.events.firstHit = a.number;
      }
    }
  }
}

function capSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_SPEED) {
    const k = MAX_SPEED / speed;
    ball.vx *= k;
    ball.vy *= k;
  }
}
`;