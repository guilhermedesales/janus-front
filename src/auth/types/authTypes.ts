export interface AuthApiError {
  status: number;
  message: string;
  details?: unknown;
  timestamp?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthJwtPayload {
  sub: string;
  nome: string;
  email: string;
  authorities: string[];
  globalAdmin: boolean;
  sistemaId: string;
  roleId: string;
  roleNome: string;
  permissions: string[];
  sessionId: string;
  iat: number;
  exp: number;
}

export interface AuthUser {
  id: string;
  nome: string;
  email: string;
  authorities: string[];
  globalAdmin: boolean;
  sistemaId: string;
  roleId: string;
  roleNome: string;
  permissions: string[];
  sessionId: string;
  iat: number;
  exp: number;
}

export interface LoginRequest {
  email: string;
  senha: string;
  sistemaId: string;
}

export interface ChallengeResponse {
  challengeId: string;
}

export interface VerifyCodeRequest {
  code: string;
  challengeId?: string;
}

export interface VerifyCodeResponse extends Partial<AuthTokens> {
  stepUpRequired: boolean;
}

export interface RegisterRequest {
  nome: string;
  email: string;
  senha: string;
  sistemaId: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse extends AuthTokens {}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ForgotPasswordVerifyRequest {
  email: string;
  code: string;
}

export interface ForgotPasswordConfirmRequest {
  challengeId?: string;
  novaSenha: string;
  confirmarNovaSenha: string;
  sistemaId: string;
}

export interface ChangePasswordRequest {
  senhaAtual: string;
  novaSenha: string;
  revogarSessoes: boolean;
}

export interface ChangePasswordVerifyRequest {
  code: string;
  challengeId?: string;
}
