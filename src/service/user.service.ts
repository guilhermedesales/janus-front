import { api } from './api';
import type { AuthUser } from '../auth/types/authTypes';

interface UsuarioMeResponse {
  id?: string;
  usuarioId?: string;
  nome?: string;
  email?: string;
  authorities?: string[];
  permissoes?: string[];
  permissions?: string[];
  globalAdmin?: boolean;
  sistemaId?: string;
  roleId?: string;
  roleNome?: string;
}

function normalizeUserProfile(payload: UsuarioMeResponse): Partial<AuthUser> {
  return {
    id: payload.id ?? payload.usuarioId,
    nome: payload.nome,
    email: payload.email,
    authorities: payload.authorities,
    permissions: payload.permissions ?? payload.permissoes,
    globalAdmin: payload.globalAdmin,
    sistemaId: payload.sistemaId,
    roleId: payload.roleId,
    roleNome: payload.roleNome,
  };
}

export const userService = {
  async getMe(): Promise<Partial<AuthUser> | null> {
    try {
      const response = await api.get('/usuario/me');
      return normalizeUserProfile((response.data ?? {}) as UsuarioMeResponse);
    } catch (error) {
      const statusCode = (error as { response?: { status?: number } }).response?.status;
      if (statusCode === 404 || statusCode === 401 || statusCode === 403) {
        return null;
      }

      throw error;
    }
  },
};
