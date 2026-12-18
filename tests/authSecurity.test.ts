import assert from 'node:assert/strict';
import { evaluatePasswordStrength, isCommonPassword } from '../src/utils/passwordPolicy';
import { formatIstDateTime } from '../src/utils/istTime';

// 1. Password policy enforces minimum 12 chars, mixed case, digit/symbol, and rejects common passwords
{
  const tooShort = evaluatePasswordStrength('Abcdef123!');
  assert.equal(tooShort.allRequiredMet, false);

  const noUpper = evaluatePasswordStrength('alllowercase123!');
  assert.equal(noUpper.allRequiredMet, false);

  const noLower = evaluatePasswordStrength('ALLUPPERCASE123!');
  assert.equal(noLower.allRequiredMet, false);

  const noDigitOrSymbol = evaluatePasswordStrength('OnlyLettersHereMore');
  assert.equal(noDigitOrSymbol.allRequiredMet, false);

  assert.equal(isCommonPassword('Password123!'), true);
  assert.equal(isCommonPassword('aaaaaaaaaaaa'), true);
  const commonAssessment = evaluatePasswordStrength('Password123!');
  assert.equal(commonAssessment.allRequiredMet, false);

  const strong = evaluatePasswordStrength('SocialSphere#2026!SecurePass');
  assert.equal(strong.allRequiredMet, true);
  assert.equal(strong.score, 4);
  assert.equal(strong.label, 'Strong');

  // Supports long passphrases (e.g. from password managers)
  const passphrase = evaluatePasswordStrength('Correct Horse Battery Staple 2026!');
  assert.equal(passphrase.allRequiredMet, true);
}

// 2. IST formatting renders UTC timestamps in Asia/Kolkata
{
  const formatted = formatIstDateTime('2026-12-18T09:00:00Z');
  assert.ok(formatted.includes('18/12/2026'), `Expected IST date in ${formatted}`);
  assert.ok(formatted.includes('2:30 PM IST'), `Expected IST time in ${formatted}`);
}

console.log('ALL FRONTEND AUTH SECURITY TESTS PASSED');
