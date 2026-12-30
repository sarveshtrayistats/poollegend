import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Platform } from 'react-native';
import { getToken } from './storage';
import { GAME_ID, GAME_PLATFORM } from '../constants/game';
import { notifyUnauthorized } from '../context/SessionContext';

export const BASE_URL = 'https://api.icashiq.com/api';

// Source the backend expects for this game's requests.
export const GAME_SOURCE = 'mobile';

// Game id and platform come from constants/game.ts (single source).
export { GAME_ID, GAME_PLATFORM };

export const getPlatformSource = (): 'ios' | 'android' | 'web' =>
  Platform.OS === 'ios' ? 'ios' : Platform.OS === 'android' ? 'android' : 'web';

// Refer & Earn
export interface ReferHistoryRaw {
  id?: number | string;
  refer_name?: string;
  name?: string;
  timeAgo?: string;
  joined?: string;
  referActive?: boolean;
  status?: string;
  coins?: number;
  earnings?: number;
}

export interface ReferData {
  totalRefer: number;
  totalReferActive: number;
  totalReferCoins: number;
  totalReferBonus: number;
  getReferHistory: ReferHistoryRaw[];
}

const api = axios.create({
  baseURL: 'https://devapi.icashiq.com/api',
  timeout: 20000,
  headers: { 'Content-Type': 'application/json' },
});

// Before every request: attach the saved token (if any).
api.interceptors.request.use(async (config) => {
  try {
    const token = await getToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {}
  return config;
});

// After every response: turn "server returned an HTML page" into a clear error.
api.interceptors.response.use(
  (response) => {
    const type = String(response.headers?.['content-type'] ?? '');
    if (typeof response.data === 'string' && type.includes('text/html')) {
      const err: any = new Error(
        'Server is not available right now or the endpoint is wrong. Please try again shortly.'
      );
      err.isHtmlResponse = true;
      return Promise.reject(err);
    }
    return response;
  },
    (error) => {
    if (error?.response?.status === 401) notifyUnauthorized();
    return Promise.reject(error);
  }
);

export const getReferData = async (userId: string): Promise<ReferData> => {
  const res = await api.post('/refer/getReferData', { user_id: userId });
  return res.data?.result as ReferData;
};

// #1 Create account
export const signupUser = (body: {
  username: string;
  email: string;
  password: string;
  platform_type?: string;
  refer_id?: number;
}) =>
  api.post('/v2/auth/createUser', {
    username: body.username,
    email: body.email,
    password: body.password,
    platform_type: body.platform_type,
    refer_id: body.refer_id ?? 0,
  });

// #2 Verify the signup code
export const verifySignupOtp = (user_id: number | string, otp: string) =>
  api.post('/v2/auth/verifyOtp', { user_id: Number(user_id), otp, source: GAME_SOURCE });

// #3 Resend the signup code
export const resendSignupOtp = (user_id: number | string, email: string) =>
  api.post('/user/resendOtp', { email });

// #4 Login
export const loginUser = (email: string, password: string) =>
  api.post('/v2/auth/login', {
    email: email.trim().toLowerCase(),
    password,
    is_social_login: 0,
    social_type: 0,
    source: GAME_SOURCE,
    platform_type: GAME_PLATFORM,
  });

// #5 Send the reset code
export const forgotPasswordRequest = (email: string) =>
  api.post('/v2/auth/forgetRequest', { email: email.trim().toLowerCase() });

// #6 Verify the reset code
export const verifyForgotPasswordOtp = (user_id: number | string, otp: string) =>
  api.post('/user/verifyforgetOtp', { user_id, otp });

// #7 Set the new password
export const resetPassword = (user_id: number | string, otp: string, password: string) =>
  api.post('/user/changePassword', { user_id, otp, password });

// #8 Which levels are completed, with star ratings
export const getResumeLevel = () =>
  api.get('/game/getResumeLevel', { params: { gameId: GAME_ID } });

// #11 Coin balance and reward history
export const getUserAllCoins = () => api.post('/reward/getUserAllCoins', {});

// #9 Level started / session sync (body is built in services/gameSession.ts)
export const postStartGameSession = (body: object) => api.post('/game/startGameSession', body);

// #10 Level started (status 0) / level finished (status 1)
export const postLevelProgress = (body: object) => api.post('/game/levelProgress', body);

// #12 Progress snapshot sent when a level is completed
export const postGameProgress = (body: object) => api.post('/game/gameProgress', body);

// History popups (inside the game screen)
export const getUserGameScore = () => api.get('/game/getUserGameScore');
export const getTransactionHistory = () =>
  api.get('/game/getTransactionHistory', { params: { type: 'Game' } });

// One place that turns any error into a readable message.
// The backend sometimes puts the message in data.result, sometimes in data.message.
export function getErrorMessage(err: any, fallback = 'Something went wrong. Please try again.') {
  if (err?.isHtmlResponse) return 'Server is not available right now. Please try again shortly.';
  const data = err?.response?.data;
  if (typeof data?.result === 'string') return data.result;
  if (typeof data?.result?.message === 'string') return data.result.message;
  if (typeof data?.message === 'string') return data.message;
  if (!err?.response) return 'Cannot reach server. Please check your connection.';
  return fallback;
}

// Permanently deletes the signed-in player's account on the server.
export const deleteUserAccount = (user_id: number | string) =>
 api.post('/user/deleteAccount', { user_id });

// Google sign-in (same endpoint for every game: social_type 1).
export const googleLoginUser = async (profile: {
  id: string;
  email: string;
  name: string;
  idToken: string | null;
  photoUrl?: string | null;
}) => {
  const storedRef = await AsyncStorage.getItem('referralId');
  const referId = Number(storedRef);
  const res = await api.post('/v2/auth/socialAuth', {
    email: profile.email,
    social_id: profile.id,
    username: profile.name,
    social_type: 1,
    refer_id: Number.isInteger(referId) && referId > 0 ? referId : 0,
    source: GAME_SOURCE,
    device_type: Platform.OS,
    platform_type: GAME_PLATFORM,
    idToken: profile.idToken,
    photoUrl: profile.photoUrl ?? null,
  });
  return parseSocialSession(res.data);
};

// Finds a node in the response that matches the test, wherever the backend nests it.
function findNode(node: any, test: (n: any) => boolean, depth = 0): any {
  if (node == null || typeof node !== 'object' || depth > 5) return null;
  if (test(node)) return node;
  for (const value of Object.values(node)) {
    const found = findNode(value, test, depth + 1);
    if (found) return found;
  }
  return null;
}

export function parseSocialSession(body: any) {
  if (body?.success === false || body?.result?.success === false) {
    throw new Error(body?.result?.message || body?.message || 'Google sign-in failed');
  }
  const userNode = findNode(body, (n) => n.id != null && (n.email || n.username));
  const tokenNode = findNode(body, (n) => typeof n.token === 'string' && n.token.length > 0);
  if (!userNode || !tokenNode) throw new Error('Google sign-in failed. Please try again.');
 
  return {
    id: String(userNode.id),
    username: userNode.username ?? '',
    email: userNode.email ?? '',
    token: String(tokenNode.token),
  };
}

export default api;