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
    case "suspend":
      suspendGame(m.value);
      break;
  }
}

// Some Android WebView versions dispatch a bubbling document message.
// Listen on both platforms without processing the same event twice.
const nativeEvents = new WeakSet();

function onNativeMessage(event) {
  if (nativeEvents.has(event)) return;
  nativeEvents.add(event);
  let message;
  try {
    message = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
  } catch (e) {
    return; // Ignore malformed JSON, but do not swallow actual engine failures.
  }
  if (!message || typeof message.type !== "string" || engineFaulted) return;
  try {
    handleNative(message);
  } catch (e) {
    failEngine(e);
  }
}

document.addEventListener("message", onNativeMessage);
window.addEventListener("message", onNativeMessage);

try {
  setupCanvas();
  postToNative({ type: "ready" });
  postToNative({ type: "visibility", hidden: pageHidden });
} catch (e) {
  failEngine(new Error("Startup: " + String(e && e.message ? e.message : e)));
}
`;