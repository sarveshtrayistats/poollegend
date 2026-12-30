import { GAME } from '../constants/game';

/** Play Store link that carries the referrer, so a friend's install can be linked to you. */
export function buildReferralLink(userId: string | number | null | undefined): string {
  const referrer = encodeURIComponent(`ref=${userId ?? ''}`);
  return `https://play.google.com/store/apps/details?id=${GAME.androidPackage}&referrer=${referrer}`;
}