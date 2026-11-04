/**
 * VotaSegura - Session Service
 * Manages remembered account email and lock state persistence.
 */

const SAVED_EMAIL_KEY = "vs_saved_email";
const SAVED_NAME_KEY = "vs_saved_name";

export function saveAccountInfo(email: string, name: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SAVED_EMAIL_KEY, email);
  localStorage.setItem(SAVED_NAME_KEY, name);
}

export function getSavedEmail(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(SAVED_EMAIL_KEY);
}

export function getSavedName(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(SAVED_NAME_KEY);
}

export function clearSavedAccount(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SAVED_EMAIL_KEY);
  localStorage.removeItem(SAVED_NAME_KEY);
}

export function hasSavedAccount(): boolean {
  return !!getSavedEmail();
}
