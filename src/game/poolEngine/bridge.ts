// New chunk: the only link between the engine and the native app.
export const POOL_BRIDGE_SRC = String.raw`
function postToNative(message) {
  if (window.ReactNativeWebView) {
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
}

function handleNative(m) {
  switch (m.type) {
    case "start":
      startMatch(m.level);
      break;
    case "power":
      setPowerValue(m.value);
      break;
    case "release":
      releaseShot(m.cancelled);
      break;
    case "nudge":
      nudgeAim(m.delta);
      break;
    case "spin":
      setSpinValue({ x: m.x, y: m.y });
      break;
    case "guide":
      toggleGuide();
      break;
    case "restart":
      restartGame();
      break;
    case "pause":
      pauseGame();
      break;
    case "resume":
      resumeGame();
      break;
  }
}

function onNativeMessage(event) {
  try {
    handleNative(typeof event.data === "string" ? JSON.parse(event.data) : event.data);
  } catch (e) {
    // ignore malformed messages
  }
}

document.addEventListener("message", onNativeMessage);
window.addEventListener("message", onNativeMessage);

try {
  setupCanvas();
  postToNative({ type: "ready" });
} catch (e) {
  postToNative({ type: "error", message: "Startup: " + String(e && e.message ? e.message : e) });
}
`;