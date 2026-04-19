/* eslint-disable react-refresh/only-export-components */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  clearLocalAuthSession,
  confirmForgotPassword,
  logoutUser,
  refreshAuthSession,
  registerUser,
  requestForgotPassword,
  startChangePassword,
  startLogin,
  verifyChangePasswordCode,
  verifyForgotPasswordCode,
  verifyLoginCode,
  verifyStepUpCode,
} from "../services/authService";
import { getAccessToken, hasRefreshToken } from "../storage/authStorage";
import { userService } from "../../service/user.service";
import type {
  AuthTokens,
  AuthJwtPayload,
  AuthUser,
  ChallengeResponse,
  ChangePasswordRequest,
  ChangePasswordVerifyRequest,
  ForgotPasswordConfirmRequest,
  ForgotPasswordRequest,
  ForgotPasswordVerifyRequest,
  LoginRequest,
  RegisterRequest,
  VerifyCodeRequest,
  VerifyCodeResponse,
} from "../types/authTypes";

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  hasPermission: (permission: string) => boolean;
  hasAnyRole: (roles: string[]) => boolean;
  startLoginFlow: (payload: LoginRequest) => Promise<ChallengeResponse>;
  verifyLoginCodeFlow: (payload: VerifyCodeRequest) => Promise<VerifyCodeResponse>;
  verifyStepUpCodeFlow: (payload: VerifyCodeRequest) => Promise<AuthTokens>;
  registerFlow: (payload: RegisterRequest) => Promise<void>;
  requestForgotPasswordFlow: (payload: ForgotPasswordRequest) => Promise<void>;
  verifyForgotPasswordCodeFlow: (
    payload: ForgotPasswordVerifyRequest,
  ) => Promise<ChallengeResponse>;
  confirmForgotPasswordFlow: (payload: ForgotPasswordConfirmRequest) => Promise<AuthTokens>;
  startChangePasswordFlow: (payload: ChangePasswordRequest) => Promise<ChallengeResponse>;
  verifyChangePasswordCodeFlow: (payload: ChangePasswordVerifyRequest) => Promise<void>;
  refreshSession: () => Promise<AuthTokens>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000;

function decodeJwtPayload(token: string): AuthJwtPayload | null {
  try {
    const payloadSegment = token.split(".")[1];
    if (!payloadSegment) {
      return null;
    }

    const normalizedPayload = payloadSegment.replace(/-/g, "+").replace(/_/g, "/");
    const paddedPayload = normalizedPayload.padEnd(
      Math.ceil(normalizedPayload.length / 4) * 4,
      "=",
    );
    const binaryPayload = atob(paddedPayload);
    const bytes = Uint8Array.from(binaryPayload, (character) => character.charCodeAt(0));
    const payloadJson = new TextDecoder().decode(bytes);

    return JSON.parse(payloadJson) as AuthJwtPayload;
  } catch {
    return null;
  }
}

function isTokenExpired(payload: AuthJwtPayload): boolean {
  return payload.exp * 1000 <= Date.now();
}

function mapPayloadToUser(payload: AuthJwtPayload): AuthUser {
  return {
    id: payload.sub,
    nome: payload.nome,
    email: payload.email,
    authorities: payload.authorities,
    globalAdmin: payload.globalAdmin,
    sistemaId: payload.sistemaId,
    roleId: payload.roleId,
    roleNome: payload.roleNome,
    permissions: payload.permissions,
    sessionId: payload.sessionId,
    iat: payload.iat,
    exp: payload.exp,
  };
}

function useAuthStateSync() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const syncFromAccessToken = useCallback((accessToken: string | null): boolean => {
    if (!accessToken) {
      setUser(null);
      setIsAuthenticated(false);
      return false;
    }

    const payload = decodeJwtPayload(accessToken);
    if (!payload || isTokenExpired(payload)) {
      setUser(null);
      setIsAuthenticated(false);
      return false;
    }

    setUser(mapPayloadToUser(payload));
    setIsAuthenticated(true);
    return true;
  }, []);

  const mergeUserProfile = useCallback((profile: Partial<AuthUser> | null) => {
    if (!profile) {
      return;
    }

    setUser((currentUser) => {
      if (!currentUser) {
        return currentUser;
      }

      return {
        ...currentUser,
        ...profile,
        id: profile.id ?? currentUser.id,
        nome: profile.nome ?? currentUser.nome,
        email: profile.email ?? currentUser.email,
        authorities: profile.authorities ?? currentUser.authorities,
        permissions: profile.permissions ?? currentUser.permissions,
        globalAdmin: profile.globalAdmin ?? currentUser.globalAdmin,
        sistemaId: profile.sistemaId ?? currentUser.sistemaId,
        roleId: profile.roleId ?? currentUser.roleId,
        roleNome: profile.roleNome ?? currentUser.roleNome,
      };
    });
  }, []);

  return {
    user,
    isAuthenticated,
    syncFromAccessToken,
    mergeUserProfile,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, syncFromAccessToken, mergeUserProfile } = useAuthStateSync();
  const [isLoading, setIsLoading] = useState(true);
  const refreshTimerRef = useRef<number | null>(null);

  const clearRefreshTimer = useCallback(() => {
    if (typeof window !== "undefined" && refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }

    refreshTimerRef.current = null;
  }, []);

  const bootstrapAuth = useCallback(async () => {
    setIsLoading(true);

    const accessToken = getAccessToken();
    if (syncFromAccessToken(accessToken)) {
      setIsLoading(false);
      return;
    }

    if (!hasRefreshToken()) {
      syncFromAccessToken(null);
      setIsLoading(false);
      return;
    }

    try {
      const refreshedTokens = await refreshAuthSession();
      syncFromAccessToken(refreshedTokens.accessToken);
    } catch {
      clearLocalAuthSession();
      syncFromAccessToken(null);
    } finally {
      setIsLoading(false);
    }
  }, [syncFromAccessToken]);

  const hydrateUserFromApi = useCallback(async () => {
    try {
      const profile = await userService.getMe();
      mergeUserProfile(profile);
    } catch (error) {
      console.warn("Nao foi possivel hidratar dados de /usuario/me.", error);
    }
  }, [mergeUserProfile]);

  useEffect(() => {
    void bootstrapAuth();
  }, [bootstrapAuth]);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }

    void hydrateUserFromApi();
  }, [hydrateUserFromApi, isAuthenticated]);

  const hasPermission = useCallback(
    (permission: string) => {
      if (!user) {
        return false;
      }

      return user.globalAdmin || user.permissions.includes(permission);
    },
    [user],
  );

  const hasAnyRole = useCallback(
    (roles: string[]) => {
      if (!user || roles.length === 0) {
        return false;
      }

      if (user.globalAdmin) {
        return true;
      }

      const authoritiesSet = new Set(user.authorities.map((authority) => authority.toUpperCase()));
      const currentRoleName = user.roleNome.toUpperCase();

      return roles.some((role) => {
        const normalizedRole = role.trim().toUpperCase();
        const prefixedRole = normalizedRole.startsWith("ROLE_")
          ? normalizedRole
          : `ROLE_${normalizedRole}`;
        const plainRole = normalizedRole.startsWith("ROLE_")
          ? normalizedRole.slice("ROLE_".length)
          : normalizedRole;

        return (
          authoritiesSet.has(normalizedRole) ||
          authoritiesSet.has(prefixedRole) ||
          currentRoleName === normalizedRole ||
          currentRoleName === prefixedRole ||
          currentRoleName === plainRole
        );
      });
    },
    [user],
  );

  const startLoginFlow = useCallback((payload: LoginRequest) => startLogin(payload), []);

  const verifyLoginCodeFlow = useCallback(
    async (payload: VerifyCodeRequest) => {
      const response = await verifyLoginCode(payload);
      if (!response.stepUpRequired && response.accessToken) {
        syncFromAccessToken(response.accessToken);
        void hydrateUserFromApi();
      }
      return response;
    },
    [hydrateUserFromApi, syncFromAccessToken],
  );

  const verifyStepUpCodeFlow = useCallback(
    async (payload: VerifyCodeRequest) => {
      const tokens = await verifyStepUpCode(payload);
      syncFromAccessToken(tokens.accessToken);
      void hydrateUserFromApi();
      return tokens;
    },
    [hydrateUserFromApi, syncFromAccessToken],
  );

  const registerFlow = useCallback((payload: RegisterRequest) => registerUser(payload), []);

  const requestForgotPasswordFlow = useCallback(
    (payload: ForgotPasswordRequest) => requestForgotPassword(payload),
    [],
  );

  const verifyForgotPasswordCodeFlow = useCallback(
    (payload: ForgotPasswordVerifyRequest) => verifyForgotPasswordCode(payload),
    [],
  );

  const confirmForgotPasswordFlow = useCallback(
    async (payload: ForgotPasswordConfirmRequest) => {
      const tokens = await confirmForgotPassword(payload);
      syncFromAccessToken(tokens.accessToken);
      void hydrateUserFromApi();
      return tokens;
    },
    [hydrateUserFromApi, syncFromAccessToken],
  );

  const startChangePasswordFlow = useCallback(
    (payload: ChangePasswordRequest) => startChangePassword(payload),
    [],
  );

  const verifyChangePasswordCodeFlow = useCallback(
    (payload: ChangePasswordVerifyRequest) => verifyChangePasswordCode(payload),
    [],
  );

  const refreshSession = useCallback(async () => {
    const tokens = await refreshAuthSession();
    syncFromAccessToken(tokens.accessToken);
    void hydrateUserFromApi();
    return tokens;
  }, [hydrateUserFromApi, syncFromAccessToken]);

  useEffect(() => {
    clearRefreshTimer();

    if (typeof window === "undefined" || !isAuthenticated || !user || !hasRefreshToken()) {
      return;
    }

    const refreshAtMs = user.exp * 1000 - TOKEN_REFRESH_BUFFER_MS;
    const delayMs = Math.max(refreshAtMs - Date.now(), 0);

    refreshTimerRef.current = window.setTimeout(() => {
      void refreshSession().catch(() => {
        clearLocalAuthSession();
        syncFromAccessToken(null);
      });
    }, delayMs);

    return clearRefreshTimer;
  }, [clearRefreshTimer, isAuthenticated, refreshSession, syncFromAccessToken, user]);

  const logout = useCallback(async () => {
    clearRefreshTimer();
    await logoutUser();
    syncFromAccessToken(null);
  }, [clearRefreshTimer, syncFromAccessToken]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated,
      isLoading,
      hasPermission,
      hasAnyRole,
      startLoginFlow,
      verifyLoginCodeFlow,
      verifyStepUpCodeFlow,
      registerFlow,
      requestForgotPasswordFlow,
      verifyForgotPasswordCodeFlow,
      confirmForgotPasswordFlow,
      startChangePasswordFlow,
      verifyChangePasswordCodeFlow,
      refreshSession,
      logout,
    }),
    [
      user,
      isAuthenticated,
      isLoading,
      hasPermission,
      hasAnyRole,
      startLoginFlow,
      verifyLoginCodeFlow,
      verifyStepUpCodeFlow,
      registerFlow,
      requestForgotPasswordFlow,
      verifyForgotPasswordCodeFlow,
      confirmForgotPasswordFlow,
      startChangePasswordFlow,
      verifyChangePasswordCodeFlow,
      refreshSession,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }

  return context;
}
