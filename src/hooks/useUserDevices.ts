import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "../service/api";
import { listUserDeviceSessions, performUserDeviceAction } from "../service/user-device.service";
import type {
  DeviceAction,
  PageableResponse,
  UserDeviceSession,
} from "../types/user-device.types";

interface UseUserDevicesOptions {
  initialPage?: number;
  initialSize?: number;
}

export function useUserDevices(options: UseUserDevicesOptions = {}) {
  const [page, setPage] = useState(options.initialPage ?? 0);
  const [size] = useState(options.initialSize ?? 10);
  const [devicesPage, setDevicesPage] = useState<PageableResponse<UserDeviceSession> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingByDevice, setActionLoadingByDevice] = useState<
    Record<string, DeviceAction | null>
  >({});
  const [actionErrorByDevice, setActionErrorByDevice] = useState<Record<string, string>>({});

  const loadDevices = useCallback(async (targetPage: number, targetSize: number) => {
    try {
      setLoading(true);
      setError(null);
      const response = await listUserDeviceSessions({ page: targetPage, size: targetSize });
      setDevicesPage(response);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Nao foi possível carregar os dispositivos."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDevices(page, size);
  }, [loadDevices, page, size]);

  const performDeviceAction = useCallback(
    async (deviceId: string, action: DeviceAction): Promise<boolean> => {
      setActionErrorByDevice((current) => {
        const next = { ...current };
        delete next[deviceId];
        return next;
      });

      setActionLoadingByDevice((current) => ({ ...current, [deviceId]: action }));

      try {
        await performUserDeviceAction(deviceId, action);
        await loadDevices(page, size);
        return true;
      } catch (requestError) {
        setActionErrorByDevice((current) => ({
          ...current,
          [deviceId]: getApiErrorMessage(requestError, "Falha ao atualizar o dispositivo."),
        }));
        return false;
      } finally {
        setActionLoadingByDevice((current) => ({ ...current, [deviceId]: null }));
      }
    },
    [loadDevices, page, size],
  );

  const reload = useCallback(async () => {
    await loadDevices(page, size);
  }, [loadDevices, page, size]);

  return {
    devices: devicesPage?.content ?? [],
    pagination: devicesPage,
    loading,
    error,
    page,
    size,
    setPage,
    reload,
    performDeviceAction,
    actionLoadingByDevice,
    actionErrorByDevice,
  };
}
