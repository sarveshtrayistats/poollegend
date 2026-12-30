// Same email rule the Color Block app uses on every auth screen.
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Accepts an email or a mobile number, for the forgot-password screen if you add mobile reset later.
export const EMAIL_OR_MOBILE_REGEX = /^(?:[^\s@]+@[^\s@]+\.[^\s@]+|\+?\d{10,15})$/;

/** Trims and lowercases an email before it is sent to the server. */
export const normalizeEmail = (value: string) => value.trim().toLowerCase();