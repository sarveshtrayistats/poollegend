// Source: engine/constants.js. Values unchanged. import/export removed.
export const POOL_CONSTANTS_SRC = String.raw`
// Table geometry in table units. The playing surface is 50 x 100 so the
// board renders portrait, exactly like a phone-shaped pool table.

const PLAY_W = 50;
const PLAY_H = 100;

const BALL_R = 1.125;
const POCKET_R = 2.35;
const CUSHION = 1.65; // green border band, outside the playing surface
const MOUTH = 1.95; // half width of the cushion gap at each pocket
const RAIL = 5.2; // playing surface edge to the outer wood edge

const FRAME_W = PLAY_W + RAIL * 2;
const FRAME_H = PLAY_H + RAIL * 2;

// Pocket visuals: big black holes sunk into chrome castings.
const CORNER_HOLE_R = 3.3;
const SIDE_HOLE_RX = 2.3;
const SIDE_HOLE_RY = 2.85;
const SIDE_HOLE_OFFSET = 1.75; // hole centre sits out in the rail

const POCKETS = [
  { x: 0, y: 0 },
  { x: PLAY_W, y: 0 },
  { x: 0, y: PLAY_H / 2 },
  { x: PLAY_W, y: PLAY_H / 2 },
  { x: 0, y: PLAY_H },
  { x: PLAY_W, y: PLAY_H },
];

const FOOT_SPOT = { x: PLAY_W / 2, y: PLAY_H * 0.25 };
const HEAD_STRING_Y = PLAY_H * 0.75;
const CUE_START = { x: PLAY_W / 2, y: HEAD_STRING_Y };

// Physics tuning. The simulation always advances in FIXED_DT slices, so the
// table behaves identically on a 60Hz and a 120Hz screen.
const FIXED_DT = 1 / 300;
const SLIDE_FRICTION = 100;
const ROLL_FRICTION = 22;
const ROLL_DRAG = 0.12;
const RESTITUTION = 0.96;
const CUSHION_RESTITUTION = 0.84;
const STOP_SPEED = 1.2;
const MAX_SPEED = 260;

const BALL_COLORS = {
  1: "#f2c40d",
  2: "#1f5fd0",
  3: "#d92b2b",
  4: "#7a2fa8",
  5: "#f07f18",
  6: "#1e8f4e",
  7: "#8c1f28",
  8: "#1a1a1a",
  9: "#f2c40d",
  10: "#1f5fd0",
  11: "#d92b2b",
  12: "#7a2fa8",
  13: "#f07f18",
  14: "#1e8f4e",
  15: "#8c1f28",
};

const BALL_RGB = {
  1: [242, 196, 13],
  2: [31, 95, 208],
  3: [217, 43, 43],
  4: [122, 47, 168],
  5: [240, 127, 24],
  6: [30, 143, 78],
  7: [140, 31, 40],
  8: [26, 26, 26],
  9: [242, 196, 13],
  10: [31, 95, 208],
  11: [217, 43, 43],
  12: [122, 47, 168],
  13: [240, 127, 24],
  14: [30, 143, 78],
  15: [140, 31, 40],
};

// Legal 8-ball rack: 8 in the middle of the third row, one solid and one
// stripe in the back corners, apex ball on the foot spot.
const RACK_ROWS = [[1], [9, 2], [10, 8, 3], [11, 4, 12, 5], [15, 6, 14, 13, 7]];
`;