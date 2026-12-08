const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generatePNR(): string {
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += CHARS.charAt(Math.floor(Math.random() * CHARS.length));
  }
  return result;
}

export function generateHoldToken(): string {
  return `hold_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}