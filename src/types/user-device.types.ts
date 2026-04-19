export interface PageableResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  numberOfElements: number;
  empty: boolean;
}

export interface PaginationParams {
  page?: number;
  size?: number;
}

export type DeviceTrustLevel = "TRUSTED" | "SUSPICIOUS" | "UNTRUSTED" | string;

export type DeviceAction = "revoke" | "deactivate" | "forget";

export interface UserDeviceSession {
  deviceId: string;
  deviceName: string;
  location: string;
  trustLevel: DeviceTrustLevel;
  riskScore: number;
  lastUsedAt: string;
}
