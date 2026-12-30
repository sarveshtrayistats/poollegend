import { Platform } from 'react-native';

/**
 * Checks Google Play for a newer version and starts the in-app update flow.
 * Returns true only if Play's update screen is now open (the splash should then wait).
 * Release builds only: in development it always returns false.
 * Never throws, so a failed check can't block the app from opening.
 */
export async function checkAndStartPlayUpdate(): Promise<boolean> {
  if (__DEV__ || Platform.OS !== 'android') return false;

  try {
    // Loaded lazily so the app still starts if the module is not installed yet.
    const mod = require('expo-in-app-updates');
    const IAU = mod.default ?? mod;

    const available = await IAU.checkNeedsUpdate?.();
    if (!available?.shouldUpdate) return false;

    await IAU.startUpdate?.({ updateType: IAU.IAUUpdateKind?.IMMEDIATE ?? 1 });
    return true;
  } catch (e) {
    console.warn('Play update check skipped', e);
    return false;
  }
}