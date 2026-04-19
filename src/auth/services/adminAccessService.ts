import { authApi } from "../../service/api";
import type {
  CreatePermissionPayload,
  CreateRolePayload,
  PageableResponse,
  PaginationParams,
  PermissionSummary,
  RoleDetail,
  RoleSummary,
  UpdatePermissionPayload,
  UpdateRolePayload,
} from "../types/adminAccessTypes";

const DEFAULT_PAGE = 0;
const DEFAULT_SIZE = 10;

function withPagination(params?: PaginationParams): { page: number; size: number } {
  return {
    page: params?.page ?? DEFAULT_PAGE,
    size: params?.size ?? DEFAULT_SIZE,
  };
}

export async function listPermissions(
  params?: PaginationParams,
): Promise<PageableResponse<PermissionSummary>> {
  const response = await authApi.get<PageableResponse<PermissionSummary>>("/permissao/listar", {
    params: withPagination(params),
  });

  return response.data;
}

export async function createPermission(payload: CreatePermissionPayload): Promise<PermissionSummary> {
  const response = await authApi.post<PermissionSummary>("/permissao/criar", payload);
  return response.data;
}

export async function updatePermission(
  permissionId: string,
  payload: UpdatePermissionPayload,
): Promise<PermissionSummary> {
  const response = await authApi.put<PermissionSummary>(`/permissao/editar/${permissionId}`, payload);
  return response.data;
}

export async function listRoles(params?: PaginationParams): Promise<PageableResponse<RoleSummary>> {
  const response = await authApi.get<PageableResponse<RoleSummary>>("/role/listar", {
    params: withPagination(params),
  });

  return response.data;
}

export async function getRoleById(roleId: string): Promise<RoleDetail> {
  const response = await authApi.get<RoleDetail>(`/role/buscar/${roleId}`);
  return response.data;
}

export async function createRole(payload: CreateRolePayload): Promise<RoleSummary> {
  const response = await authApi.post<RoleSummary>("/role/criar", payload);
  return response.data;
}

// Endpoint pre-adicionado para quando o PUT de roles estiver disponivel na API.
export async function updateRole(roleId: string, payload: UpdateRolePayload): Promise<RoleSummary> {
  const response = await authApi.put<RoleSummary>(`/role/editar/${roleId}`, payload);
  return response.data;
}
