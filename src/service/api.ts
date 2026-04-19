import axios from "axios";
import type { AxiosInstance } from "axios";
import {
    clearAuthStorage,
    getAccessToken,
    getRefreshToken,
    setAuthTokens,
} from "../auth/storage/authStorage";
import type { AuthApiError, RefreshTokenResponse } from "../auth/types/authTypes";

function getRequiredEnvVar(name: "VITE_AUTH_API_URL" | "VITE_BACKEND_API_URL"): string {
    const value = import.meta.env[name];

    if (!value) {
        throw new Error(`${name} nao definido. Configure no arquivo .env da raiz do projeto.`);
    }

    return value;
}

function getApiTimeout(): number {
    const timeoutFromEnv = Number(import.meta.env.VITE_API_TIMEOUT_MS);

    if (!Number.isFinite(timeoutFromEnv) || timeoutFromEnv <= 0) {
        return 10000;
    }

    return timeoutFromEnv;
}

export const AUTH_API_URL = getRequiredEnvVar("VITE_AUTH_API_URL");
export const BACKEND_API_URL = getRequiredEnvVar("VITE_BACKEND_API_URL");
export const API_TIMEOUT_MS = getApiTimeout();

const baseConfig = {
    timeout: API_TIMEOUT_MS,
    headers: {
        "Content-Type": "application/json",
    },
};

export const api = axios.create({
    ...baseConfig,
    baseURL: BACKEND_API_URL,
});

export const authApi = axios.create({
    ...baseConfig,
    baseURL: AUTH_API_URL,
});

export const publicAuthApi = axios.create({
    ...baseConfig,
    baseURL: AUTH_API_URL,
});

// Alias mantido para compatibilidade com imports existentes.
export const publicApi = publicAuthApi;

interface RetryRequestConfig {
    url?: string;
    headers?: Record<string, string>;
    _retry?: boolean;
}

let isRefreshing = false;
let pendingQueue: Array<(token: string | null) => void> = [];

function flushPendingQueue(token: string | null): void {
    pendingQueue.forEach((callback) => callback(token));
    pendingQueue = [];
}

function shouldSkipRefresh(url?: string): boolean {
    return Boolean(url?.includes("/auth/refresh-token"));
}

function clearSessionAndRedirect(): void {
    clearAuthStorage();

    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
        window.location.href = "/login";
    }
}

function applyAuthHeader(config: RetryRequestConfig): RetryRequestConfig {
    const accessToken = getAccessToken();
    if (!accessToken) {
        return config;
    }

    const headers = (config.headers ?? {}) as Record<string, string>;
    headers.Authorization = `Bearer ${accessToken}`;
    config.headers = headers;

    return config;
}

async function refreshAndRetry(error: unknown, retryClient: AxiosInstance) {
    const axiosError = error as {
        config?: RetryRequestConfig;
        response?: {
            status?: number;
        };
    };

    const originalRequest = axiosError.config;
    const statusCode = axiosError.response?.status;

    if (
        statusCode !== 401 ||
        !originalRequest ||
        originalRequest._retry ||
        shouldSkipRefresh(originalRequest.url)
    ) {
        return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
        return new Promise((resolve, reject) => {
            pendingQueue.push((newAccessToken) => {
                if (!newAccessToken) {
                    reject(error);
                    return;
                }

                const headers = (originalRequest.headers ?? {}) as Record<string, string>;
                headers.Authorization = `Bearer ${newAccessToken}`;
                originalRequest.headers = headers;

                resolve(retryClient(originalRequest));
            });
        });
    }

    isRefreshing = true;

    try {
        const refreshToken = getRefreshToken();
        if (!refreshToken) {
            throw new Error("Refresh token nao encontrado.");
        }

        const refreshResponse = await publicAuthApi.post<RefreshTokenResponse>("/auth/refresh-token", {
            refreshToken,
        });

        if (!refreshResponse.data.accessToken || !refreshResponse.data.refreshToken) {
            throw new Error("Resposta de refresh invalida.");
        }

        setAuthTokens({
            accessToken: refreshResponse.data.accessToken,
            refreshToken: refreshResponse.data.refreshToken,
        });

        flushPendingQueue(refreshResponse.data.accessToken);

        const headers = (originalRequest.headers ?? {}) as Record<string, string>;
        headers.Authorization = `Bearer ${refreshResponse.data.accessToken}`;
        originalRequest.headers = headers;

        return retryClient(originalRequest);
    } catch (refreshError) {
        flushPendingQueue(null);
        clearSessionAndRedirect();
        return Promise.reject(refreshError);
    } finally {
        isRefreshing = false;
    }
}

function configureAuthenticatedClient(client: AxiosInstance): void {
    client.interceptors.request.use((config) =>
        applyAuthHeader(config as RetryRequestConfig) as typeof config,
    );

    client.interceptors.response.use(
        (response) => response,
        (error) => refreshAndRetry(error, client),
    );
}

configureAuthenticatedClient(api);
configureAuthenticatedClient(authApi);

export function toApiError(error: unknown): AuthApiError {
    if (axios.isAxiosError(error)) {
        const responseData = error.response?.data as Partial<AuthApiError> | undefined;

        return {
            status: responseData?.status ?? error.response?.status ?? 500,
            message: responseData?.message ?? error.message ?? "Erro inesperado.",
            details: responseData?.details,
            timestamp: responseData?.timestamp,
        };
    }

    if (error instanceof Error) {
        return {
            status: 500,
            message: error.message,
        };
    }

    return {
        status: 500,
        message: "Erro inesperado.",
    };
}

export function getApiErrorMessage(error: unknown, fallback = "Erro inesperado."): string {
    const normalizedError = toApiError(error);
    return normalizedError.message || fallback;
}