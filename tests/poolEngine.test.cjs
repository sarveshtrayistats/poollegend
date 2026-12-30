// Run without React Native or an emulator: node --test tests/poolEngine.test.cjs
// Exercise the actual WebView script with deterministic browser/canvas doubles.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '..', 'src', 'game', 'poolEngine');
const index = fs.readFileSync(path.join(dir, 'index.ts'), 'utf8');
const imports = new Map([...index.matchAll(/import \{ (\w+) \} from '\.\/(\w+)';/g)].map(m => [m[1], m[2]]));
const order = index.match(/POOL_ENGINE_SOURCE = \[([\s\S]*?)\]\.join/)[1].match(/POOL_\w+_SRC/g);
const source = order.map(name => {
  const text = fs.readFileSync(path.join(dir, imports.get(name) + '.ts'), 'utf8');
  return text.split('String.raw`')[1].split('`;')[0];
}).join('\n');

function harness({ width = 400, height = 800, dpr = 3 } = {}) {
  let now = 0;
  let id = 0;
  const frames = new Map();
  const timers = new Map();
  const messages = [];
  const canvases = [];
  const stats = { draws: 0, gradients: 0, images: 0, throwDraw: false };

  function eventTarget(target = {}) {
    const handlers = new Map();
    target.addEventListener = (event, fn) => {
      if (!handlers.has(event)) handlers.set(event, []);
      handlers.get(event).push(fn);
    };
    target.fire = (event, data = {}) => {
      for (const fn of handlers.get(event) || []) fn(data);
    };
    return target;
  }

  function newCanvas() {
    const isMain = !canvases.length;
    const ctx = new Proxy({
      clearRect() {
        if (isMain) {
          if (stats.throwDraw) throw new Error('forced canvas error');
          stats.draws++;
        }
      },
      createImageData(w, h) {
        stats.images++;
        return { data: new Uint8ClampedArray(w * h * 4) };
      },
      createRadialGradient() {
        stats.gradients++;
        return { addColorStop() {} };
      },
      createLinearGradient() {
        stats.gradients++;
        return { addColorStop() {} };
      },
    }, {
      get(obj, key) {
        return key in obj ? obj[key] : (...args) => {
          for (const arg of args) {
            if (typeof arg === 'number') assert.ok(Number.isFinite(arg), 'non-finite canvas argument: ' + key);
          }
        };
      },
    });
    const canvas = eventTarget({
      width: 300, height: 150, style: {},
      get clientWidth() { return host.clientWidth; },
      get clientHeight() { return host.clientHeight; },
      getBoundingClientRect: () => ({ left: 0, top: 0 }),
      getContext: () => ctx,
    });
    canvases.push(canvas);
    return canvas;
  }

  const host = { clientWidth: width, clientHeight: height, appendChild() {} };
  const document = eventTarget({
    hidden: false,
    getElementById: () => host,
    createElement: () => newCanvas(),
  });
  const window = eventTarget({
    devicePixelRatio: dpr, innerWidth: width, innerHeight: height,
    ReactNativeWebView: { postMessage: message => messages.push(JSON.parse(message)) },
  });
  const context = vm.createContext({
    document, window, console,
    performance: { now: () => now },
    requestAnimationFrame: fn => { frames.set(++id, fn); return id; },
    cancelAnimationFrame: key => frames.delete(key),
    setTimeout: (fn, delay) => { timers.set(++id, { fn, at: now + delay }); return id; },
    clearTimeout: key => timers.delete(key),
  });
  vm.runInContext(source, context, { timeout: 1000 });
  const evalInEngine = code => vm.runInContext(code, context, { timeout: 1000 });
  function send(m) { document.fire('message', { data: JSON.stringify(m) }); }
  function tick(ms = 1000 / 60) {
    now += ms;
    for (const [key, timer] of [...timers]) {
      if (timer.at <= now && timers.delete(key)) timer.fn();
    }
    const batch = [...frames];
    for (const [key, fn] of batch) {
      if (frames.delete(key)) fn(now);
    }
    assert.ok(frames.size <= 1, 'no duplicate render loops');
    assert.ok(timers.size <= 2, 'no accumulating bot timers');
  }
  function advanceFrames(count, ms) {
    for (let i = 0; i < count; i++) tick(ms);
  }
  return { stats, messages, canvases, document, window, host, frames, timers, send,
    tick, advanceFrames, evalInEngine };
}

function start(h) {
  assert.equal(h.messages[0].type, 'ready');
  h.send({ type: 'start', level: 'rookie', nonce: 1 });
  h.tick();
}

test('idle canvas skips redundant draws and caps high-DPI backing buffers', () => {
  const h = harness({ width: 1200, height: 2400, dpr: 4 });
  start(h);
  h.advanceFrames(120);
  assert.ok(h.stats.draws <= 4, 'idle clock updates should not trigger 120 draws');
  assert.ok(h.canvases[0].width * h.canvases[0].height <= 1000000);
  assert.ok(h.canvases[1].width * h.canvases[1].height <= 1000000);
  assert.ok(h.messages.some(m => m.type === 'heartbeat'));
});

test('high-power shot uses bounded physics work and at most 30 draws per second', () => {
  const h = harness();
  start(h);
  h.evalInEngine('var simulationSteps = 0; var originalAdvance = advance; advance = (world, dt) => { simulationSteps++; originalAdvance(world, dt); };');
  h.send({ type: 'power', value: 1 });
  h.send({ type: 'release', cancelled: false });
  const oldDraws = h.stats.draws;
  h.advanceFrames(120, 1000 / 120);
  assert.ok(h.stats.draws - oldDraws <= 31);
  assert.equal(h.evalInEngine('poolGame.phase'), 'shooting');
  const before = h.evalInEngine('simulationSteps');
  h.tick(1000);
  assert.ok(h.evalInEngine('simulationSteps') - before <= 15);
  assert.ok(h.messages.some(m => m.type === 'diagnostic' && m.message.includes('Slow frame')));
});

test('manual pause, background, and visibility stop frames and bot timers independently', () => {
  const h = harness();
  start(h);
  h.evalInEngine('poolGame.turn = "bot"; startBotTurn();');
  assert.equal(h.timers.size, 1);
  h.send({ type: 'pause' });
  assert.equal(h.frames.size, 0);
  assert.equal(h.timers.size, 0);
  h.send({ type: 'suspend', value: true });
  h.send({ type: 'suspend', value: false });
  assert.equal(h.frames.size, 0, 'returning to app must not dismiss manual pause');
  h.send({ type: 'resume' });
  assert.equal(h.frames.size, 1);
  assert.equal(h.timers.size, 1);
  h.document.hidden = true;
  h.document.fire('visibilitychange');
  assert.equal(h.frames.size, 0);
  assert.equal(h.timers.size, 0);
  h.tick(60000);
  h.document.hidden = false;
  h.document.fire('visibilitychange');
  assert.equal(h.frames.size, 1);
  assert.equal(h.timers.size, 1);
  h.advanceFrames(120);
  assert.ok(['striking', 'shooting'].includes(h.evalInEngine('poolGame.phase')));
});

test('a suspended in-progress shot resumes without simulating background time', () => {
  const h = harness();
  start(h);
  h.send({ type: 'power', value: 1 });
  h.send({ type: 'release', cancelled: false });
  h.advanceFrames(30);
  const shotTime = h.evalInEngine('shotTime');
  h.send({ type: 'suspend', value: true });
  h.tick(60000);
  h.send({ type: 'suspend', value: false });
  h.tick();
  assert.equal(h.evalInEngine('shotTime'), shotTime);
  h.advanceFrames(10);
  assert.ok(h.evalInEngine('shotTime') > shotTime);
});

test('fatal render exception reports once and stops all work', () => {
  const h = harness();
  start(h);
  h.stats.throwDraw = true;
  h.send({ type: 'guide' });
  h.advanceFrames(5);
  h.advanceFrames(120);
  assert.equal(h.frames.size, 0);
  assert.equal(h.timers.size, 0);
  const errors = h.messages.filter(m => m.type === 'error');
  assert.equal(errors.length, 1);
  assert.equal(errors[0].fatal, true);
  assert.match(errors[0].message, /forced canvas error/);
  h.send({ type: 'restart' });
  assert.equal(h.frames.size, 0, 'faulted documents must be remounted, never reused');
});

test('zero-size layout and duplicate resize events do not allocate or render', () => {
  const h = harness({ width: 0, height: 0 });
  start(h);
  assert.equal(h.stats.draws, 0);
  h.host.clientWidth = 400;
  h.host.clientHeight = 800;
  h.window.fire('resize');
  h.advanceFrames(5);
  const count = h.canvases.length;
  const draws = h.stats.draws;
  h.window.fire('resize');
  h.advanceFrames(5);
  assert.equal(h.canvases.length, count);
  assert.equal(h.stats.draws, draws);
  assert.equal(h.messages.filter(m => m.type === 'error').length, 0);
});

test('repeated shots/restarts keep sprite allocation bounded and ball coordinates finite', () => {
  const h = harness();
  start(h);
  h.evalInEngine('Math.random = () => 0.51');
  let shots = 0;
  // Ten simulated minutes of gameplay, including bot turns, pocketing and racks.
  for (let i = 0; i < 36000; i++) {
    if (i % 30 === 0) {
      const phase = h.evalInEngine('poolGame.phase');
      const turn = h.evalInEngine('poolGame.turn');
      if (phase === 'over') h.send({ type: 'restart' });
      else if (phase === 'aim' && turn === 'player') {
        if (h.evalInEngine('poolGame.ballInHand')) h.evalInEngine('poolGame.ballInHand = false; aimPlayerAtTarget();');
        h.send({ type: 'spin', x: 0.3, y: -0.5 });
        h.send({ type: 'power', value: 0.9 });
        h.send({ type: 'release', cancelled: false });
        shots++;
      }
    }
    h.tick();
  }
  assert.ok(shots >= 10, 'player should be able to keep taking shots');
  assert.ok(h.evalInEngine('poolGame.world.balls.every(b => [b.x,b.y,b.vx,b.vy].every(Number.isFinite))'));
  assert.ok(h.canvases.length <= 20, 'main, table, 16 ball sprites, and 2 lighting sprites');
  assert.equal(h.messages.filter(m => m.type === 'error').length, 0);
  assert.ok(h.stats.images <= 16, 'no new image buffers on pocket animations or re-racks');
});

test('a bubbling Android bridge event is handled exactly once', () => {
  const h = harness();
  start(h);
  const before = h.evalInEngine('aim.angle');
  const event = { data: JSON.stringify({ type: 'nudge', delta: 0.03 }) };
  h.document.fire('message', event);
  h.window.fire('message', event);
  assert.ok(Math.abs(h.evalInEngine('aim.angle') - before - 0.03) < 1e-9);
});
