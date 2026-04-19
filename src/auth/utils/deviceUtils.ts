const DEVICE_ID_KEY = "deviceId";

function generateFallbackUuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

export function generateDeviceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }

  return generateFallbackUuid();
}

export function getDeviceId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return localStorage.getItem(DEVICE_ID_KEY);
}

export function getOrCreateDeviceId(): string {
  const existingDeviceId = getDeviceId();
  if (existingDeviceId) {
    return existingDeviceId;
  }

  const newDeviceId = generateDeviceId();
  localStorage.setItem(DEVICE_ID_KEY, newDeviceId);
  return newDeviceId;
}

export function clearDeviceId(): void {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.removeItem(DEVICE_ID_KEY);
}
