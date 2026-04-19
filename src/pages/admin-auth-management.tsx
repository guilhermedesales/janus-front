import { motion } from "framer-motion";
import { ArrowLeft, KeyRound, RefreshCw, Shield, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth";
import ErrorMessage from "../components/ui/ErrorMessage";
import Input from "../components/ui/Input";
import {
  createPermission,
  createRole,
  getRoleById,
  listPermissions,
  listRoles,
  updatePermission,
  updateRole,
} from "../auth/services/adminAccessService";
import type {
  PageableResponse,
  PermissionSummary,
  RoleDetail,
  RoleSummary,
} from "../auth/types/adminAccessTypes";
import { getApiErrorMessage } from "../service/api";

type AdminTab = "roles" | "permissions";

const PAGE_SIZE = 10;
const ROLE_SELECTOR_SIZE = 100;

function formatDate(dateValue: string): string {
  const parsedDate = new Date(dateValue);

  if (Number.isNaN(parsedDate.getTime())) {
    return "-";
  }

  return parsedDate.toLocaleString("pt-BR");
}

function roleDisplayName(role: RoleSummary): string {
  if (role.sistemaNome) {
    return `${role.nome} (${role.sistemaNome})`;
  }

  return role.nome;
}

export default function AdminAuthManagement() {
  const navigate = useNavigate();
  const { user, hasAnyRole } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>("roles");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [rolesPage, setRolesPage] = useState(0);
  const [permissionsPage, setPermissionsPage] = useState(0);

  const [rolesData, setRolesData] = useState<PageableResponse<RoleSummary> | null>(null);
  const [permissionsData, setPermissionsData] =
    useState<PageableResponse<PermissionSummary> | null>(null);

  const [roleOptions, setRoleOptions] = useState<RoleSummary[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleDetail | null>(null);

  const [isLoadingRoles, setIsLoadingRoles] = useState(false);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
  const [isLoadingRoleDetails, setIsLoadingRoleDetails] = useState(false);
  const [isSubmittingRole, setIsSubmittingRole] = useState(false);
  const [isSubmittingPermission, setIsSubmittingPermission] = useState(false);
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);
  const [isUpdatingPermission, setIsUpdatingPermission] = useState(false);

  const [newRoleNome, setNewRoleNome] = useState("");
  const [newRoleDescricao, setNewRoleDescricao] = useState("");
  const [newRoleSistemaId, setNewRoleSistemaId] = useState(user?.sistemaId ?? "");

  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [editingRoleNome, setEditingRoleNome] = useState("");
  const [editingRoleDescricao, setEditingRoleDescricao] = useState("");
  const [editingRoleSistemaId, setEditingRoleSistemaId] = useState("");

  const [newPermissionNome, setNewPermissionNome] = useState("");
  const [newPermissionDescricao, setNewPermissionDescricao] = useState("");
  const [newPermissionRoleId, setNewPermissionRoleId] = useState("");

  const [editingPermissionId, setEditingPermissionId] = useState<string | null>(null);
  const [editingPermissionNome, setEditingPermissionNome] = useState("");
  const [editingPermissionDescricao, setEditingPermissionDescricao] = useState("");
  const [editingPermissionRoleId, setEditingPermissionRoleId] = useState("");

  const isAdmin = hasAnyRole(["ROLE_GLOBAL_ADMIN", "ROLE_ADMIN"]);

  const canEditCurrentSystemId = useMemo(() => !user?.sistemaId || user.globalAdmin, [user]);

  useEffect(() => {
    if (user?.sistemaId && !newRoleSistemaId) {
      setNewRoleSistemaId(user.sistemaId);
    }
  }, [newRoleSistemaId, user]);

  const fetchRolesPage = useCallback(async (page: number) => {
    setIsLoadingRoles(true);

    try {
      const response = await listRoles({ page, size: PAGE_SIZE });
      setRolesData(response);
      return response;
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel listar roles."));
      return null;
    } finally {
      setIsLoadingRoles(false);
    }
  }, []);

  const fetchPermissionsPage = useCallback(async (page: number) => {
    setIsLoadingPermissions(true);

    try {
      const response = await listPermissions({ page, size: PAGE_SIZE });
      setPermissionsData(response);
      return response;
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel listar permissoes."));
      return null;
    } finally {
      setIsLoadingPermissions(false);
    }
  }, []);

  const fetchRoleOptions = useCallback(async () => {
    try {
      const response = await listRoles({ page: 0, size: ROLE_SELECTOR_SIZE });
      setRoleOptions(response.content);
    } catch {
      setRoleOptions([]);
    }
  }, []);

  useEffect(() => {
    void fetchRolesPage(rolesPage);
  }, [fetchRolesPage, rolesPage]);

  useEffect(() => {
    void fetchPermissionsPage(permissionsPage);
  }, [fetchPermissionsPage, permissionsPage]);

  useEffect(() => {
    void fetchRoleOptions();
  }, [fetchRoleOptions]);

  async function refreshCurrentTab(): Promise<void> {
    if (activeTab === "roles") {
      await fetchRolesPage(rolesPage);
      await fetchRoleOptions();
      return;
    }

    await fetchPermissionsPage(permissionsPage);
  }

  async function handleSelectRoleDetails(roleId: string): Promise<void> {
    setError(null);
    setSuccess(null);
    setIsLoadingRoleDetails(true);

    try {
      const roleDetails = await getRoleById(roleId);
      setSelectedRole(roleDetails);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel buscar detalhes da role."));
    } finally {
      setIsLoadingRoleDetails(false);
    }
  }

  async function handleCreateRole(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (!newRoleNome.trim() || !newRoleDescricao.trim() || !newRoleSistemaId.trim()) {
      setError("Preencha nome, descricao e sistemaId para criar a role.");
      return;
    }

    setError(null);
    setSuccess(null);
    setIsSubmittingRole(true);

    try {
      await createRole({
        nome: newRoleNome.trim(),
        descricao: newRoleDescricao.trim(),
        sistemaId: newRoleSistemaId.trim(),
      });

      setSuccess("Role criada com sucesso.");
      setNewRoleNome("");
      setNewRoleDescricao("");
      setRolesPage(0);
      await fetchRolesPage(0);
      await fetchRoleOptions();
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel criar a role."));
    } finally {
      setIsSubmittingRole(false);
    }
  }

  async function handleUpdateRole(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (!editingRoleId) {
      setError("Selecione uma role para editar.");
      return;
    }

    if (!editingRoleNome.trim() || !editingRoleDescricao.trim() || !editingRoleSistemaId.trim()) {
      setError("Preencha nome, descricao e sistemaId para editar a role.");
      return;
    }

    setError(null);
    setSuccess(null);
    setIsUpdatingRole(true);

    try {
      await updateRole(editingRoleId, {
        nome: editingRoleNome.trim(),
        descricao: editingRoleDescricao.trim(),
        sistemaId: editingRoleSistemaId.trim(),
      });

      setSuccess("Role atualizada com sucesso.");
      setEditingRoleId(null);
      setEditingRoleNome("");
      setEditingRoleDescricao("");
      setEditingRoleSistemaId("");
      await fetchRolesPage(rolesPage);
      await fetchRoleOptions();
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Nao foi possivel atualizar a role. Se o endpoint PUT de role ainda nao estiver ativo, isso e esperado.",
        ),
      );
    } finally {
      setIsUpdatingRole(false);
    }
  }

  async function handleCreatePermission(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (!newPermissionNome.trim() || !newPermissionDescricao.trim() || !newPermissionRoleId) {
      setError("Preencha nome, descricao e role para criar a permissao.");
      return;
    }

    setError(null);
    setSuccess(null);
    setIsSubmittingPermission(true);

    try {
      await createPermission({
        nome: newPermissionNome.trim(),
        descricao: newPermissionDescricao.trim(),
        roleId: newPermissionRoleId,
      });

      setSuccess("Permissao criada com sucesso.");
      setNewPermissionNome("");
      setNewPermissionDescricao("");
      setPermissionsPage(0);
      await fetchPermissionsPage(0);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel criar a permissao."));
    } finally {
      setIsSubmittingPermission(false);
    }
  }

  async function handleUpdatePermission(event: FormEvent): Promise<void> {
    event.preventDefault();

    if (!editingPermissionId) {
      setError("Selecione uma permissao para editar.");
      return;
    }

    if (
      !editingPermissionNome.trim() ||
      !editingPermissionDescricao.trim() ||
      !editingPermissionRoleId
    ) {
      setError("Preencha nome, descricao e role para editar a permissao.");
      return;
    }

    setError(null);
    setSuccess(null);
    setIsUpdatingPermission(true);

    try {
      await updatePermission(editingPermissionId, {
        nome: editingPermissionNome.trim(),
        descricao: editingPermissionDescricao.trim(),
        roleId: editingPermissionRoleId,
      });

      setSuccess("Permissao atualizada com sucesso.");
      setEditingPermissionId(null);
      setEditingPermissionNome("");
      setEditingPermissionDescricao("");
      setEditingPermissionRoleId("");
      await fetchPermissionsPage(permissionsPage);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, "Nao foi possivel atualizar a permissao."));
    } finally {
      setIsUpdatingPermission(false);
    }
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100 px-4 dark:bg-slate-950">
        <div className="max-w-lg space-y-3 rounded-2xl bg-white p-8 text-center shadow-lg dark:bg-slate-900">
          <Shield className="mx-auto h-10 w-10 text-red-500" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Acesso Restrito</h1>
          <p className="text-gray-600 dark:text-slate-300">
            Esta tela esta disponivel apenas para os perfis ROLE_GLOBAL_ADMIN e ROLE_ADMIN.
          </p>
          <button
            type="button"
            onClick={() => navigate("/focus")}
            className="mt-2 rounded-lg bg-gray-900 px-4 py-2 text-white hover:bg-gray-700 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            Voltar ao painel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-slate-100 via-gray-50 to-blue-50 px-4 py-6 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 md:px-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-7xl space-y-6"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate("/focus")}
              className="rounded-xl border border-gray-200 p-2 text-gray-600 transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Voltar"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-slate-100">
                Admin de Roles e Permissoes
              </h1>
              <p className="text-sm text-gray-600 dark:text-slate-300">
                Gerencie permissoes e roles da Auth API para o sistema atual.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refreshCurrentTab()}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoadingRoles || isLoadingPermissions ? "animate-spin" : ""}`}
            />
            Atualizar
          </button>
        </header>

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700 dark:border-emerald-700/40 dark:bg-emerald-900/25 dark:text-emerald-200">
            {success}
          </div>
        )}

        <ErrorMessage message={error} onDismiss={() => setError(null)} />

        <div className="flex w-full rounded-xl bg-white p-1 shadow-sm dark:bg-slate-900 md:w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("roles")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === "roles"
                ? "bg-slate-900 text-white dark:bg-sky-500"
                : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            Roles
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("permissions")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              activeTab === "permissions"
                ? "bg-slate-900 text-white dark:bg-sky-500"
                : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            Permissoes
          </button>
        </div>

        {activeTab === "roles" && (
          <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
            <div className="space-y-6">
              <form
                onSubmit={handleCreateRole}
                className="space-y-4 rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900"
              >
                <div className="flex items-center gap-2 text-gray-900 dark:text-slate-100">
                  <ShieldCheck className="h-5 w-5 text-indigo-600" />
                  <h2 className="text-lg font-semibold">Criar Role</h2>
                </div>

                <Input
                  type="text"
                  label="Nome"
                  placeholder="ADMIN"
                  value={newRoleNome}
                  onChange={(event) => setNewRoleNome(event.target.value)}
                  required
                />

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-200">
                    Descricao
                  </label>
                  <textarea
                    value={newRoleDescricao}
                    onChange={(event) => setNewRoleDescricao(event.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    rows={3}
                    required
                  />
                </div>

                <Input
                  type="text"
                  label="Sistema ID"
                  placeholder="UUID do sistema"
                  value={newRoleSistemaId}
                  onChange={(event) => setNewRoleSistemaId(event.target.value)}
                  readOnly={!canEditCurrentSystemId}
                  required
                />

                <button
                  type="submit"
                  disabled={isSubmittingRole}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmittingRole ? "Criando role..." : "Criar role"}
                </button>
              </form>

              {editingRoleId && (
                <form
                  onSubmit={handleUpdateRole}
                  className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm dark:border-amber-700/40 dark:bg-amber-900/20"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-amber-900 dark:text-amber-200">
                      Editar Role
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingRoleId(null)}
                      className="text-xs font-medium text-amber-700 underline dark:text-amber-300"
                    >
                      cancelar
                    </button>
                  </div>

                  <Input
                    type="text"
                    label="Nome"
                    value={editingRoleNome}
                    onChange={(event) => setEditingRoleNome(event.target.value)}
                    required
                  />

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-200">
                      Descricao
                    </label>
                    <textarea
                      value={editingRoleDescricao}
                      onChange={(event) => setEditingRoleDescricao(event.target.value)}
                      className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      rows={3}
                      required
                    />
                  </div>

                  <Input
                    type="text"
                    label="Sistema ID"
                    value={editingRoleSistemaId}
                    onChange={(event) => setEditingRoleSistemaId(event.target.value)}
                    readOnly={!canEditCurrentSystemId}
                    required
                  />

                  <button
                    type="submit"
                    disabled={isUpdatingRole}
                    className="w-full rounded-xl bg-amber-600 px-4 py-3 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isUpdatingRole ? "Atualizando..." : "Atualizar role (PUT pre-adicionado)"}
                  </button>
                </form>
              )}
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900">
                <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-slate-100">
                  Roles cadastradas
                </h2>

                {isLoadingRoles && (
                  <p className="text-sm text-gray-500 dark:text-slate-400">Carregando roles...</p>
                )}

                {!isLoadingRoles && rolesData && rolesData.content.length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-slate-400">
                    Nenhuma role encontrada.
                  </p>
                )}

                <div className="space-y-3">
                  {rolesData?.content.map((role) => (
                    <motion.div
                      key={role.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-xl border border-gray-200 p-4 dark:border-slate-700"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-slate-100">
                            {roleDisplayName(role)}
                          </p>
                          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">
                            {role.descricao}
                          </p>
                          <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                            ID: {role.id}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-slate-400">
                            Atualizado: {formatDate(role.updatedAt)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleSelectRoleDetails(role.id)}
                            className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                          >
                            Detalhes
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoleId(role.id);
                              setEditingRoleNome(role.nome);
                              setEditingRoleDescricao(role.descricao);
                              setEditingRoleSistemaId(role.sistemaId ?? user?.sistemaId ?? "");
                            }}
                            className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-700/50 dark:bg-amber-900/30 dark:text-amber-200 dark:hover:bg-amber-900/45"
                          >
                            Editar
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {rolesData && (
                  <div className="mt-5 flex items-center justify-between text-sm">
                    <button
                      type="button"
                      onClick={() => setRolesPage((current) => Math.max(current - 1, 0))}
                      disabled={rolesData.first}
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Anterior
                    </button>
                    <span className="text-gray-600 dark:text-slate-300">
                      Pagina {rolesData.number + 1} de {Math.max(rolesData.totalPages, 1)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRolesPage((current) => current + 1)}
                      disabled={rolesData.last}
                      className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Proxima
                    </button>
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900">
                <h2 className="mb-3 text-lg font-semibold text-gray-900 dark:text-slate-100">
                  Detalhes da role
                </h2>

                {isLoadingRoleDetails && (
                  <p className="text-sm text-gray-500 dark:text-slate-400">
                    Carregando detalhes...
                  </p>
                )}

                {!isLoadingRoleDetails && !selectedRole && (
                  <p className="text-sm text-gray-500 dark:text-slate-400">
                    Selecione uma role para listar as permissoes.
                  </p>
                )}

                {!isLoadingRoleDetails && selectedRole && (
                  <div className="space-y-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">
                        {selectedRole.nome}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-slate-300">
                        {selectedRole.descricao}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selectedRole.permissoes?.map((permission) => (
                        <span
                          key={permission.id}
                          className="rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200"
                        >
                          {permission.nome}
                        </span>
                      ))}

                      {selectedRole.permissoes?.length === 0 && (
                        <span className="text-sm text-gray-500 dark:text-slate-400">
                          Sem permissoes vinculadas.
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {activeTab === "permissions" && (
          <section className="grid gap-6 lg:grid-cols-[380px_1fr]">
            <div className="space-y-6">
              <form
                onSubmit={handleCreatePermission}
                className="space-y-4 rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900"
              >
                <div className="flex items-center gap-2 text-gray-900 dark:text-slate-100">
                  <KeyRound className="h-5 w-5 text-teal-600" />
                  <h2 className="text-lg font-semibold">Criar Permissao</h2>
                </div>

                <Input
                  type="text"
                  label="Nome"
                  placeholder="categoria:create"
                  value={newPermissionNome}
                  onChange={(event) => setNewPermissionNome(event.target.value)}
                  required
                />

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-200">
                    Descricao
                  </label>
                  <textarea
                    value={newPermissionDescricao}
                    onChange={(event) => setNewPermissionDescricao(event.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    rows={3}
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-200">
                    Role
                  </label>
                  <select
                    value={newPermissionRoleId}
                    onChange={(event) => setNewPermissionRoleId(event.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-900 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    required
                  >
                    <option value="">Selecione uma role</option>
                    {roleOptions.map((role) => (
                      <option key={role.id} value={role.id}>
                        {roleDisplayName(role)}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isSubmittingPermission}
                  className="w-full rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmittingPermission ? "Criando permissao..." : "Criar permissao"}
                </button>
              </form>

              {editingPermissionId && (
                <form
                  onSubmit={handleUpdatePermission}
                  className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50 p-5 shadow-sm dark:border-sky-700/40 dark:bg-sky-900/20"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-blue-900 dark:text-sky-200">
                      Editar Permissao
                    </h3>
                    <button
                      type="button"
                      onClick={() => setEditingPermissionId(null)}
                      className="text-xs font-medium text-blue-700 underline dark:text-sky-300"
                    >
                      cancelar
                    </button>
                  </div>

                  <Input
                    type="text"
                    label="Nome"
                    value={editingPermissionNome}
                    onChange={(event) => setEditingPermissionNome(event.target.value)}
                    required
                  />

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-200">
                      Descricao
                    </label>
                    <textarea
                      value={editingPermissionDescricao}
                      onChange={(event) => setEditingPermissionDescricao(event.target.value)}
                      className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      rows={3}
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-200">
                      Role
                    </label>
                    <select
                      value={editingPermissionRoleId}
                      onChange={(event) => setEditingPermissionRoleId(event.target.value)}
                      className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      required
                    >
                      <option value="">Selecione uma role</option>
                      {roleOptions.map((role) => (
                        <option key={role.id} value={role.id}>
                          {roleDisplayName(role)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isUpdatingPermission}
                    className="w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isUpdatingPermission ? "Atualizando..." : "Atualizar permissao"}
                  </button>
                </form>
              )}
            </div>

            <div className="rounded-2xl bg-white p-5 shadow-sm dark:bg-slate-900">
              <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-slate-100">
                Permissoes cadastradas
              </h2>

              {isLoadingPermissions && (
                <p className="text-sm text-gray-500 dark:text-slate-400">
                  Carregando permissoes...
                </p>
              )}

              {!isLoadingPermissions && permissionsData && permissionsData.content.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-slate-400">
                  Nenhuma permissao encontrada.
                </p>
              )}

              <div className="space-y-3">
                {permissionsData?.content.map((permission) => (
                  <motion.div
                    key={permission.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-xl border border-gray-200 p-4 dark:border-slate-700"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-slate-100">
                          {permission.nome}
                        </p>
                        <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">
                          {permission.descricao}
                        </p>
                        <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                          Role: {permission.roleNome}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                          ID: {permission.id}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-slate-400">
                          Atualizado: {formatDate(permission.updatedAt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingPermissionId(permission.id);
                          setEditingPermissionNome(permission.nome);
                          setEditingPermissionDescricao(permission.descricao);
                          setEditingPermissionRoleId(permission.roleId);
                        }}
                        className="rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition hover:bg-blue-100 dark:border-sky-700/50 dark:bg-sky-900/30 dark:text-sky-200 dark:hover:bg-sky-900/45"
                      >
                        Editar
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>

              {permissionsData && (
                <div className="mt-5 flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => setPermissionsPage((current) => Math.max(current - 1, 0))}
                    disabled={permissionsData.first}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Anterior
                  </button>
                  <span className="text-gray-600 dark:text-slate-300">
                    Pagina {permissionsData.number + 1} de {Math.max(permissionsData.totalPages, 1)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPermissionsPage((current) => current + 1)}
                    disabled={permissionsData.last}
                    className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Proxima
                  </button>
                </div>
              )}
            </div>
          </section>
        )}
      </motion.div>
    </div>
  );
}
