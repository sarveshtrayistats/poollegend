export type PasswordCheck = { isValid: boolean; error: string };
export type Strength = 'weak' | 'medium' | 'strong';

const distinct = (s: string) => new Set(s).size;
const hasRepeatRun = (s: string) => /(.)\1{3,}/.test(s);

/** Removes the name and email from the password, so only the remainder is judged. */
function stripPersonal(password: string, personal: string[]): string {
  let rest = password.toLowerCase();
  for (const p of personal) {
    if (p) rest = rest.split(p.toLowerCase()).join('');
  }
  return rest;
}

export function validateStrongPassword(password: string, fullName = '', email = ''): PasswordCheck {
  const pw = password.trim();
  const lower = pw.toLowerCase();
  const name = fullName.trim().toLowerCase();
  const mail = email.trim().toLowerCase();

  if (pw.length < 8) return { isValid: false, error: 'Password must be at least 8 characters' };

  // Exact matches with the name or email are always weak.
  if ((name && lower === name) || (mail && lower === mail)) {
    return { isValid: false, error: 'Password must not be your name or email' };
  }

  // Containing the full email is weak.
  if (mail && lower.includes(mail)) {
    return { isValid: false, error: 'Password must not contain your email' };
  }

  const longAndVaried = pw.length > 10 && distinct(pw) > 4;
  const personalParts = [name.split(' ')[0], mail.split('@')[0]].filter(Boolean);
  const containsPersonal = personalParts.some((p) => lower.includes(p));

  if (containsPersonal) {
    const rest = stripPersonal(pw, personalParts);
    if (rest.length < 6 || distinct(rest) < 3) {
      return { isValid: false, error: 'Password is too similar to your name or email' };
    }
  }

  if (!longAndVaried && hasRepeatRun(pw)) {
    return { isValid: false, error: 'Avoid repeating the same character 4 or more times' };
  }

  if (!/[a-z]/i.test(pw) || !/[0-9]/.test(pw)) {
    return { isValid: false, error: 'Use both letters and numbers' };
  }

  return { isValid: true, error: '' };
}

/** Strength for the bar under the password field. */
export function evaluatePasswordStrength(password: string, fullName = '', email = ''): Strength {
  if (!validateStrongPassword(password, fullName, email).isValid) return 'weak';
  if (password.length > 10 && distinct(password) > 4) return 'strong';
  return 'medium';
}