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

export interface RoleSummary {
  id: string;
  nome: string;
  descricao: string;
  sistemaId: string | null;
  sistemaNome: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RolePermissionReference {
  id: string;
  nome: string;
}

export interface RoleDetail extends RoleSummary {
  permissoes: RolePermissionReference[];
}

export interface PermissionSummary {
  id: string;
  nome: string;
  descricao: string;
  roleId: string;
  roleNome: string;
  sistemaId: string | null;
  sistemaNome: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRolePayload {
  sistemaId: string;
  nome: string;
  descricao: string;
}

export interface UpdateRolePayload {
  sistemaId: string;
  nome: string;
  descricao: string;
}

export interface CreatePermissionPayload {
  nome: string;
  descricao: string;
  roleId: string;
}

export interface UpdatePermissionPayload {
  nome: string;
  descricao: string;
  roleId: string;
}

export interface PaginationParams {
  page?: number;
  size?: number;
}
