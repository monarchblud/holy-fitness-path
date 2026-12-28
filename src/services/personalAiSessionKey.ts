/**
 * Optional individual visitor API key helper (Bring Your Own Key — session only).
 *
 * Security & billing guarantees:
 * - Stored strictly in memory and `sessionStorage` (cleared automatically when the tab closes).
 * - NEVER written to `localStorage`, NEVER exported in JSON backups, and NEVER sent to Daily Path's owner.
 * - Used ONLY when the visitor explicitly enters their own key so requests run on their own Google account.
 */
const SESSION_KEY_NAME = 'daily-path:session-only:gemini-key';
let inMemoryKey = '';

export function getPersonalAiSessionKey(): string {
  if (inMemoryKey) return inMemoryKey;
  if (typeof window === 'undefined' || !window.sessionStorage) return '';
  try {
    const val = window.sessionStorage.getItem(SESSION_KEY_NAME) || '';
    inMemoryKey = val.trim();
    return inMemoryKey;
  } catch {
    return '';
  }
}

export function setPersonalAiSessionKey(key: string): void {
  const clean = key.trim();
  inMemoryKey = clean;
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    if (clean) {
      window.sessionStorage.setItem(SESSION_KEY_NAME, clean);
    } else {
      window.sessionStorage.removeItem(SESSION_KEY_NAME);
    }
  } catch {
    // sessionStorage unavailable; keep in memory only
  }
}

export function clearPersonalAiSessionKey(): void {
  setPersonalAiSessionKey('');
}

export function getPersonalAiKeyHint(): string | null {
  const key = getPersonalAiSessionKey();
  if (!key || key.length < 8) return null;
  return `••••${key.slice(-4)}`;
}
