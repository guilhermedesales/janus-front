import { authApi, publicAuthApi } from "../../service/api";
import {
  clearAuthStorage,
  clearChallengeId,
  getChallengeId,
  getRefreshToken,
  setAuthTokens,
  setChallengeId,
} from "../storage/authStorage";
import type {
  AuthTokens,
  ChallengeResponse,
  ChangePasswordRequest,
  ChangePasswordVerifyRequest,
  ForgotPasswordConfirmRequest,
  ForgotPasswordRequest,
  ForgotPasswordVerifyRequest,
  LoginRequest,
  RefreshTokenResponse,
  RegisterRequest,
  VerifyCodeRequest,
  VerifyCodeResponse,
} from "../types/authTypes";
import { getOrCreateDeviceId } from "../utils/deviceUtils";

function requireChallengeId(challengeId?: string): string {
  const challengeFromSession = getChallengeId();
  const resolvedChallenge = challengeId ?? challengeFromSession;

  if (!resolvedChallenge) {
    throw new Error("ChallengeId nao encontrado. Reinicie o fluxo de autenticacao.");
  }

  return resolvedChallenge;
}

function persistTokens(tokens: Partial<AuthTokens>): AuthTokens {
  if (!tokens.accessToken || !tokens.refreshToken) {
    throw new Error("Resposta de autenticacao invalida: tokens ausentes.");
  }

  const resolvedTokens: AuthTokens = {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
  };

  setAuthTokens(resolvedTokens);
  return resolvedTokens;
}

export async function startLogin(payload: LoginRequest): Promise<ChallengeResponse> {
  const response = await publicAuthApi.post<ChallengeResponse>("/auth/login", payload);
  setChallengeId(response.data.challengeId);
  return response.data;
}

export async function verifyLoginCode(payload: VerifyCodeRequest): Promise<VerifyCodeResponse> {
  const challengeId = requireChallengeId(payload.challengeId);
  const deviceId = getOrCreateDeviceId();

  const response = await publicAuthApi.post<VerifyCodeResponse>("/auth/login/verify-code", {
    code: payload.code,
    challengeId,
    deviceId,
  });

  if (!response.data.stepUpRequired) {
    persistTokens(response.data);
    clearChallengeId();
  }

  return response.data;
}

export async function verifyStepUpCode(payload: VerifyCodeRequest): Promise<AuthTokens> {
  const challengeId = requireChallengeId(payload.challengeId);
  const deviceId = getOrCreateDeviceId();

  const response = await publicAuthApi.post<AuthTokens>("/auth/login/step-up/verify-code", {
    code: payload.code,
    challengeId,
    deviceId,
  });

  const tokens = persistTokens(response.data);
  clearChallengeId();
  return tokens;
}

export async function refreshAuthSession(): Promise<AuthTokens> {
  const refreshToken = getRefreshToken();

  if (!refreshToken) {
    throw new Error("Refresh token nao encontrado.");
  }

  const response = await publicAuthApi.post<RefreshTokenResponse>("/auth/refresh-token", {
    refreshToken,
  });

  return persistTokens(response.data);
}

export async function registerUser(payload: RegisterRequest): Promise<void> {
  await publicAuthApi.post("/auth/register", payload);
}

export async function requestForgotPassword(payload: ForgotPasswordRequest): Promise<void> {
  await publicAuthApi.post("/auth/esqueci-senha/request", payload);
}

export async function verifyForgotPasswordCode(
  payload: ForgotPasswordVerifyRequest,
): Promise<ChallengeResponse> {
  const response = await publicAuthApi.post<ChallengeResponse>("/auth/esqueci-senha/verify-code", payload);
  setChallengeId(response.data.challengeId);
  return response.data;
}

export async function confirmForgotPassword(payload: ForgotPasswordConfirmRequest): Promise<AuthTokens> {
  const challengeId = requireChallengeId(payload.challengeId);
  const deviceId = getOrCreateDeviceId();

  const response = await publicAuthApi.post<AuthTokens>("/auth/esqueci-senha/confirm", {
    challengeId,
    novaSenha: payload.novaSenha,
    confirmarNovaSenha: payload.confirmarNovaSenha,
    sistemaId: payload.sistemaId,
    deviceId,
  });

  const tokens = persistTokens(response.data);
  clearChallengeId();
  return tokens;
}

export async function startChangePassword(payload: ChangePasswordRequest): Promise<ChallengeResponse> {
  const deviceId = getOrCreateDeviceId();

  const response = await authApi.put<ChallengeResponse>("/auth/alterar-senha", {
    senhaAtual: payload.senhaAtual,
    novaSenha: payload.novaSenha,
    revogarSessoes: payload.revogarSessoes,
    deviceId,
  });

  setChallengeId(response.data.challengeId);
  return response.data;
}

export async function verifyChangePasswordCode(
  payload: ChangePasswordVerifyRequest,
): Promise<void> {
  const challengeId = requireChallengeId(payload.challengeId);
  const deviceId = getOrCreateDeviceId();

  await authApi.post("/auth/alterar-senha/verify-code", {
    code: payload.code,
    challengeId,
    deviceId,
  });

  clearChallengeId();
}

export async function logoutUser(): Promise<void> {
  try {
    await authApi.post("/auth/logout");
  } finally {
    clearAuthStorage();
  }
}

export function clearLocalAuthSession(): void {
  clearAuthStorage();
}
