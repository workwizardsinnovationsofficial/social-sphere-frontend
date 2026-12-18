const COMMON_COMPROMISED_PASSWORDS = new Set([
  '123456789012',
  '1234567890123',
  'password1234',
  'password123!',
  'password12345',
  'qwertyuiop12',
  'qwerty123456',
  'admin1234567',
  'welcome12345',
  'welcome1234!',
  'letmein12345',
  'changeme1234',
  'socialsphere',
  'socialsphere1',
  'socialsphere123',
  'iloveyou1234',
  'abc123456789',
  'football1234',
  'baseball1234',
  'monkey123456',
  'dragon123456',
  'master123456',
  'sunshine1234',
  'princess1234',
  'trustno11234',
  'passw0rd1234',
  'p@ssword1234',
  'p@ssw0rd1234',
]);

export function isCommonPassword(password: string): boolean {
  const lowered = password.trim().toLowerCase();
  if (!lowered) return false;
  if (COMMON_COMPROMISED_PASSWORDS.has(lowered)) return true;
  if (lowered.length >= 12 && new Set(lowered).size <= 3) return true;
  const compact = lowered.replace(/[^a-z0-9]/g, '');
  return COMMON_COMPROMISED_PASSWORDS.has(compact);
}

export interface PasswordRuleCheck {
  id: string;
  label: string;
  met: boolean;
}

export interface PasswordStrengthAssessment {
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: PasswordRuleCheck[];
  allRequiredMet: boolean;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthAssessment {
  const hasMinLen = password.length >= 12 && password.length <= 256;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasDigitOrSymbol = /[\d\W_]/.test(password);
  const notCommon = password.length > 0 && !isCommonPassword(password);

  const checks: PasswordRuleCheck[] = [
    { id: 'length', label: 'At least 12 characters (supports long passphrases)', met: hasMinLen },
    { id: 'upper', label: 'At least 1 uppercase letter (A-Z)', met: hasUpper },
    { id: 'lower', label: 'At least 1 lowercase letter (a-z)', met: hasLower },
    { id: 'digitOrSymbol', label: 'At least 1 number or special character', met: hasDigitOrSymbol },
    { id: 'notCommon', label: 'Not a commonly used or repetitive password', met: notCommon },
  ];

  const allRequiredMet = hasMinLen && hasUpper && hasLower && hasDigitOrSymbol && notCommon;

  if (!password) {
    return { score: 0, label: 'Too weak', checks, allRequiredMet: false };
  }

  let points = 0;
  if (hasMinLen) points += 1;
  if (password.length >= 16) points += 1;
  if (hasUpper && hasLower) points += 1;
  if (hasDigitOrSymbol) points += 1;
  if (!notCommon) points = Math.min(points, 1);

  const score = Math.max(1, Math.min(4, points)) as 1 | 2 | 3 | 4;
  const labelMap: Record<1 | 2 | 3 | 4, PasswordStrengthAssessment['label']> = {
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    score: allRequiredMet && score < 3 ? 3 : score,
    label: allRequiredMet && score < 3 ? 'Good' : labelMap[score],
    checks,
    allRequiredMet,
  };
}
