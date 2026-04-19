import axios from "axios";
import { authApi } from "./api";
import type {
  DeviceAction,
  PageableResponse,
  PaginationParams,
  UserDeviceSession,
} from "../types/user-device.types";

const DEFAULT_PAGE = 0;
const DEFAULT_SIZE = 10;

function withPagination(params?: PaginationParams): { page: number; size: number } {
  return {
    page: params?.page ?? DEFAULT_PAGE,
    size: params?.size ?? DEFAULT_SIZE,
  };
}

async function tryRequests(requests: Array<() => Promise<unknown>>): Promise<void> {
  let lastError: unknown;

  for (const request of requests) {
    try {
      await request();
      return;
    } catch (error) {
      lastError = error;

      if (!axios.isAxiosError(error)) {
        throw error;
      }

      const statusCode = error.response?.status;
      if (statusCode && ![404, 405].includes(statusCode)) {
        throw error;
      }
    }
  }

  throw lastError ?? new Error("Nao foi possível executar a ação no dispositivo.");
}

function actionRequests(deviceId: string, action: DeviceAction): Array<() => Promise<unknown>> {
  if (action === "revoke") {
    return [
      () => authApi.patch(`/user-device/revogar/${deviceId}`),
      () => authApi.patch(`/user-device/${deviceId}/revogar`),
      () => authApi.post(`/user-device/revogar/${deviceId}`),
    ];
  }

  if (action === "deactivate") {
    return [
      () => authApi.patch(`/user-device/desativar/${deviceId}`),
      () => authApi.patch(`/user-device/${deviceId}/desativar`),
      () => authApi.post(`/user-device/desativar/${deviceId}`),
    ];
  }

  return [
    () => authApi.delete(`/user-device/esquecer/${deviceId}`),
    () => authApi.delete(`/user-device/${deviceId}/esquecer`),
    () => authApi.post(`/user-device/esquecer/${deviceId}`),
  ];
}

export async function listUserDeviceSessions(
  params?: PaginationParams,
): Promise<PageableResponse<UserDeviceSession>> {
  const response = await authApi.get<PageableResponse<UserDeviceSession>>("/user-device/listar", {
    params: withPagination(params),
  });

  return response.data;
}

export async function performUserDeviceAction(deviceId: string, action: DeviceAction): Promise<void> {
  await tryRequests(actionRequests(deviceId, action));
}
