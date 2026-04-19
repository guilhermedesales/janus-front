import type { AuthTokens } from "../types/authTypes";

const ACCESS_TOKEN_COOKIE_KEY = "accessToken";
const REFRESH_TOKEN_COOKIE_KEY = "refreshToken";
const CHALLENGE_ID_KEY = "challengeId";
const COOKIE_TTL_DAYS = 7;

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

function isSecureCookieContext(): boolean {
  if (!isBrowser()) {
    return false;
  }

  return window.location.protocol === "https:" || window.location.hostname === "localhost";
}

function setCookie(name: string, value: string, ttlDays: number = COOKIE_TTL_DAYS): void {
  if (!isBrowser()) {
    return;
  }

  const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
  const secureFlag = isSecureCookieContext() ? ";Secure" : "";
  const encodedValue = encodeURIComponent(value);

  document.cookie = `${name}=${encodedValue};expires=${expiresAt.toUTCString()};path=/;SameSite=Lax${secureFlag}`;
}

function getCookie(name: string): string | null {
  if (!isBrowser()) {
    return null;
  }

  const cookiePrefix = `${name}=`;
  const cookies = document.cookie.split(";");

  for (const rawCookie of cookies) {
    const cookie = rawCookie.trim();
    if (cookie.startsWith(cookiePrefix)) {
      return decodeURIComponent(cookie.substring(cookiePrefix.length));
    }
  }

  return null;
}

function deleteCookie(name: string): void {
  if (!isBrowser()) {
    return;
  }

  const secureFlag = isSecureCookieContext() ? ";Secure" : "";
  document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;SameSite=Lax${secureFlag}`;
}

export function getAccessToken(): string | null {
  return getCookie(ACCESS_TOKEN_COOKIE_KEY);
}

export function getRefreshToken(): string | null {
  return getCookie(REFRESH_TOKEN_COOKIE_KEY);
}

export function hasRefreshToken(): boolean {
  return Boolean(getRefreshToken());
}

export function setAuthTokens(tokens: AuthTokens): void {
  setCookie(ACCESS_TOKEN_COOKIE_KEY, tokens.accessToken);
  setCookie(REFRESH_TOKEN_COOKIE_KEY, tokens.refreshToken);
}

export function clearAuthTokens(): void {
  deleteCookie(ACCESS_TOKEN_COOKIE_KEY);
  deleteCookie(REFRESH_TOKEN_COOKIE_KEY);
}

export function setChallengeId(challengeId: string): void {
  if (!isBrowser()) {
    return;
  }

  sessionStorage.setItem(CHALLENGE_ID_KEY, challengeId);
}

export function getChallengeId(): string | null {
  if (!isBrowser()) {
    return null;
  }

  return sessionStorage.getItem(CHALLENGE_ID_KEY);
}

export function clearChallengeId(): void {
  if (!isBrowser()) {
    return;
  }

  sessionStorage.removeItem(CHALLENGE_ID_KEY);
}

export function clearAuthStorage(): void {
  clearAuthTokens();
  clearChallengeId();
}
