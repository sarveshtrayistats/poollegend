import { Linking } from 'react-native';

export const SUPPORT_EMAIL = 'support@icashiq.com';
const DISCORD_INVITE_CODE = '2Vp9ec4EG6';
const DISCORD_APP_URL = `discord://invite/${DISCORD_INVITE_CODE}`;
const DISCORD_WEB_URL = `https://discord.com/invite/${DISCORD_INVITE_CODE}`;
const WEBSITE_URL = 'https://icashiq.com';

export type SupportLink = 'discord' | 'email' | 'website';

/** Opens one of the three support options. Discord tries the app first, then the browser. */
export async function openSupportLink(kind: SupportLink) {
  try {
    if (kind === 'discord') {
      const canOpenApp = await Linking.canOpenURL(DISCORD_APP_URL);
      await Linking.openURL(canOpenApp ? DISCORD_APP_URL : DISCORD_WEB_URL);
    } else if (kind === 'email') {
      await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Pool Pro Master support')}`);
    } else {
      await Linking.openURL(WEBSITE_URL);
    }
  } catch {
    if (kind === 'discord') Linking.openURL(DISCORD_WEB_URL).catch(() => {});
  }
}