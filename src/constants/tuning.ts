export const HUD_VISIBLE = true;
export const CAMERA = {
  height: 12.0,
  distance: 12.0,
  sideways: 0.35,
  lookAhead: -11.0,
  lookHeight: 0.5,
  lookSideways: 0.2,
  smooth: 0.08,
  fov: 58,
};
export const BANNER = {
  topPortrait: 400,
  topLandscape: 40,
  width: 136,
  height: 64,
  borderWidth: 4,
  fontSize: 26,
  quizWidth: 250,
  quizHeight: 104,
  quizTitleSize: 15,
  quizIconSize: 46,
};

export const TUNING_SRC = `const CAMERA_TUNE = ${JSON.stringify(CAMERA)};
let enginePaused = false;
function later(fn, ms) {
  setTimeout(function tick() { if (enginePaused) setTimeout(tick, 100); else fn(); }, ms);
}`;