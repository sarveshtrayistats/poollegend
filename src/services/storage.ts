import AsyncStorage from '@react-native-async-storage/async-storage';

const KEYS = {
  token: 'token',
  userId: 'user_id',
  userName: 'user_name',
  userEmail: 'user_email',
  referralId: 'referralId',
  soundEnabled: 'sound_enabled',
} as const;

const SESSION_KEYS = [KEYS.token, KEYS.userId, KEYS.userName, KEYS.userEmail];

// Named functions, used by api.ts and the screens.
export const getToken = () => AsyncStorage.getItem(KEYS.token);
export const getUserId = () => AsyncStorage.getItem(KEYS.userId);
export const getUserName = () => AsyncStorage.getItem(KEYS.userName);
export const getReferralId = () => AsyncStorage.getItem(KEYS.referralId);

export const getSoundEnabled = async () =>
  (await AsyncStorage.getItem(KEYS.soundEnabled)) !== 'false';
export const setSoundEnabled = (on: boolean) =>
  AsyncStorage.setItem(KEYS.soundEnabled, String(on));

// Grouped object, used by the session context.
export const storage = {
  async saveSession(s: { token: string; userId?: string; name?: string; email?: string }) {
    await AsyncStorage.setItem(KEYS.token, s.token);
    if (s.userId) await AsyncStorage.setItem(KEYS.userId, s.userId);
    if (s.name) await AsyncStorage.setItem(KEYS.userName, s.name);
    if (s.email) await AsyncStorage.setItem(KEYS.userEmail, s.email);
  },
  getToken,
  getUserId,
  getUserName,
  getReferralId,
  getSoundEnabled,
  setSoundEnabled,
  clearSession: () => AsyncStorage.multiRemove(SESSION_KEYS),
};