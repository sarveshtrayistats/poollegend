import * as ScreenOrientation from 'expo-screen-orientation';

/** Locks the screen to portrait. Never throws, so a failure can't break the screen. */
export async function lockPortrait() {
  try {
    await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  } catch {}
}

/** Lets the screen rotate freely again. */
export async function unlockOrientation() {
  try {
    await ScreenOrientation.unlockAsync();
  } catch {}
}