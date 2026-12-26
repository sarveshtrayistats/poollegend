// Source: engine/rules.js. Exports removed, logic and on-screen text unchanged.
export const POOL_RULES_SRC = String.raw`
function groupOf(number) {
  if (!number || number === 8) return null;
  return number < 8 ? "solids" : "stripes";
}

function remainingOf(balls, group) {
  return balls
    .filter((b) => b.active && b.number !== 0 && groupOf(b.number) === group)
    .map((b) => b.number)
    .sort((a, b) => a - b);
}

function createGame(botName) {
  if (botName === undefined) botName = "Bot";
  return {
    world: { balls: createRack(), events: freshEvents() },
    turn: "player",
    groups: { player: null, bot: null },
    open: true,
    stage: "break",
    ballInHand: false,
    phase: "aim",
    winner: null,
    message: "Your break",
    messageDetail: "Hit hard: pot a ball or drive 4 balls to the cushions",
    kitchen: true,
    canMove: true,
    messageTone: "neutral",
    botName: botName,
  };
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function spotEight(balls) {
  const eight = balls.find((b) => b.number === 8);
  let y = FOOT_SPOT.y;
  const blocked = () =>
    balls.some((b) => b !== eight && b.active && Math.hypot(b.x - FOOT_SPOT.x, b.y - y) < BALL_R * 2);
  while (y > BALL_R && blocked()) y -= 0.25;
  Object.assign(eight, { x: FOOT_SPOT.x, y: y, vx: 0, vy: 0, rx: 0, ry: 0, active: true, drop: null });
}

function resolveShot(game, events) {
  const shooter = game.turn;
  const opponent = shooter === "player" ? "bot" : "player";
  const you = shooter === "player";
  const name = you ? "You" : game.botName;
  const other = you ? game.botName : "You";
  const own = game.groups[shooter];
  const onEight = events.onEight;
  const cuePocketed = events.cuePocketed;
  const firstHit = events.firstHit;
  const pocketed = events.pocketed.slice();
  const isBreak = game.stage === "break";
  const rails = events.railBalls.filter((n) => n !== 0).length;

  const base = {
    winner: null, phase: "aim", turn: opponent, groups: game.groups,
    open: game.open, stage: "play", ballInHand: false, kitchen: false,
  };
  const say = (message, messageDetail, messageTone) => ({ message: message, messageDetail: messageDetail, messageTone: messageTone });

  if (isBreak && !cuePocketed && !pocketed.length && rails < 4) {
    return Object.assign({}, base, {
      stage: "break",
      world: { balls: createRack(), events: freshEvents() },
    }, say("Illegal break", "Fewer than 4 balls reached a cushion. " + other + " to re-break", "bad"));
  }

  let foul = "";
  if (cuePocketed) foul = "Scratch! The cue ball dropped";
  else if (firstHit === null) foul = "Complete miss";
  else if (!isBreak && firstHit === 8 && !onEight) foul = "Hit the 8 ball first";
  else if (!isBreak && own && !onEight && groupOf(firstHit) !== own) foul = "Wrong group hit first";
  else if (!isBreak && !pocketed.length && !events.railAfterHit) foul = "No cushion after contact";

  if (pocketed.includes(8)) {
    if (isBreak) {
      spotEight(game.world.balls);
      return Object.assign({}, base, {
        turn: foul ? opponent : shooter,
        ballInHand: Boolean(foul),
        kitchen: Boolean(foul),
      }, say("8 ball on the break!", "No loss. The 8 goes back on its spot", "neutral"));
    }
    const legal = onEight && !foul;
    return Object.assign({}, base, {
      winner: legal ? shooter : opponent,
      phase: "over",
      turn: shooter,
    }, legal
      ? say("Game, set, match!", name + " cleared the group and sank the 8", "good")
      : say("8 ball disaster", foul ? foul + " while sinking the 8" : "The 8 dropped too early", "bad"));
  }

  let groups = game.groups;
  let open = game.open;
  let claimed = "";
  if (open && !foul && !isBreak && pocketed.length) {
    claimed = groupOf(pocketed[0]);
    groups = {};
    groups[shooter] = claimed;
    groups[opponent] = claimed === "solids" ? "stripes" : "solids";
    open = false;
  }

  const scored = pocketed.filter((n) => open || groupOf(n) === groups[shooter]);
  const keep = !foul && scored.length > 0;
  const turn = keep ? shooter : opponent;
  const left = groups[shooter] ? remainingOf(game.world.balls, groups[shooter]).length : null;
  const next = turn === "player" ? "Your shot" : game.botName + " to shoot";

  let text;
  if (foul) {
    text = say(foul, "Foul: " + (other === "You" ? "you get" : other + " gets") + " ball in hand", "bad");
  } else if (claimed) {
    const mine = groups.player.toUpperCase();
    text = say("You are " + mine + "!", you ? "Aim at the " + groups.player + ". Shoot again" : game.botName + " took " + claimed, "good");
  } else if (keep) {
    const title = scored.length > 1
      ? pick(["Double pot!", "Two for one!", "What a shot!"])
      : pick(["Clean pot!", "Nicely done!", "Straight in!", "Smooth stroke!"]);
    const detail = left === 0 ? "Now for the 8 ball" : scored.join(", ") + " ball down. Shoot again";
    text = say(title, detail, "good");
  } else if (pocketed.length) {
    text = say("Wrong colour down", "That helps the other side. " + next, "neutral");
  } else {
    text = say(pick(["No pot this time", "Just missed!", "Stays on the table"]), next, "neutral");
  }

  return Object.assign({}, base, {
    turn: turn,
    groups: groups,
    open: open,
    ballInHand: Boolean(foul),
    kitchen: Boolean(foul) && isBreak,
  }, text);
}
`;
