import { motion } from "framer-motion";
import {
  Bell,
  Globe,
  Palette,
  Clock,
  Moon,
  Sun,
  Volume2,
  Tag,
  Settings,
  Monitor,
  Laptop,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  RefreshCcw,
  Ban,
  PlugZap,
  Trash2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCategories } from "../../hooks/useCategories";
import { useUserDevices } from "../../hooks/useUserDevices";
import CategoryManager from "../../components/focus/categoria/CategoryManager";
import { useTheme } from "../../contexts/useTheme";
import PageHeader from "../../components/focus/PageHeader";
import type { DeviceAction, UserDeviceSession } from "../../types/user-device.types";

interface ThemeOption {
  value: "light" | "dark" | "system";
  label: string;
  description: string;
  icon: LucideIcon;
}

interface DeviceActionConfig {
  action: DeviceAction;
  label: string;
  icon: LucideIcon;
  className: string;
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    value: "light",
    label: "Claro",
    description: "Interface sempre no modo claro",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Escuro",
    description: "Interface sempre no modo escuro",
    icon: Moon,
  },
  {
    value: "system",
    label: "Sistema",
    description: "Segue automaticamente o sistema operacional",
    icon: Monitor,
  },
];

const DEVICE_ACTIONS: DeviceActionConfig[] = [
  {
    action: "revoke",
    label: "Revogar",
    icon: Ban,
    className:
      "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-600/50 dark:bg-amber-900/20 dark:text-amber-200 dark:hover:bg-amber-900/35",
  },
  {
    action: "deactivate",
    label: "Desativar",
    icon: PlugZap,
    className:
      "border-orange-300 bg-orange-50 text-orange-800 hover:bg-orange-100 dark:border-orange-600/50 dark:bg-orange-900/20 dark:text-orange-200 dark:hover:bg-orange-900/35",
  },
  {
    action: "forget",
    label: "Esquecer",
    icon: Trash2,
    className:
      "border-red-300 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-600/50 dark:bg-red-900/20 dark:text-red-200 dark:hover:bg-red-900/35",
  },
];

function formatLastUsed(isoDate: string): string {
  const parsedDate = new Date(isoDate);
  return parsedDate.toLocaleString("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function formatRelativeLastUsed(isoDate: string): string {
  const parsedDate = new Date(isoDate).getTime();
  const now = Date.now();
  const diffMs = parsedDate - now;

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  const formatter = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" });

  if (Math.abs(diffMs) < hour) {
    return formatter.format(Math.round(diffMs / minute), "minute");
  }

  if (Math.abs(diffMs) < day) {
    return formatter.format(Math.round(diffMs / hour), "hour");
  }

  return formatter.format(Math.round(diffMs / day), "day");
}

function getTrustStyles(session: UserDeviceSession): {
  badgeClass: string;
  icon: LucideIcon;
  label: string;
} {
  const trustLevel = session.trustLevel?.toUpperCase();

  if (trustLevel === "TRUSTED") {
    return {
      badgeClass: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200",
      icon: ShieldCheck,
      label: "Confiável",
    };
  }

  if (trustLevel === "SUSPICIOUS") {
    return {
      badgeClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200",
      icon: ShieldAlert,
      label: "Suspeito",
    };
  }

  return {
    badgeClass: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-200",
    icon: ShieldX,
    label: trustLevel || "Nao confiável",
  };
}

function getActionLabel(action: DeviceAction): string {
  if (action === "revoke") return "Revogando...";
  if (action === "deactivate") return "Desativando...";
  return "Esquecendo...";
}

export default function SettingsView() {
  const { categories, createCategory, deleteCategory } = useCategories();
  const { themeMode, setThemeMode, resolvedTheme } = useTheme();

  const {
    devices,
    pagination,
    loading: loadingDevices,
    error: devicesError,
    setPage,
    reload,
    performDeviceAction,
    actionLoadingByDevice,
    actionErrorByDevice,
  } = useUserDevices({ initialPage: 0, initialSize: 10 });

  return (
    <div className="flex h-full flex-col overflow-hidden bg-gradient-to-br from-gray-50 to-blue-50 dark:from-slate-950 dark:to-slate-900">
      <PageHeader
        icon={Settings}
        iconBgGradient="from-gray-500 to-gray-700"
        title="Configuracoes"
        subtitle="Personalize sua experiencia no Janus"
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-5xl p-4 sm:p-6 lg:p-8">
          <div className="space-y-6">
            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-slate-100">
                <Tag className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                Categorias
              </h2>
              <CategoryManager
                categories={categories}
                onCreateCategory={createCategory}
                onDeleteCategory={deleteCategory}
              />
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-slate-100">
                <Globe className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                Geral
              </h2>

              <div className="space-y-4">
                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">Idioma</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Escolha seu idioma preferido
                    </p>
                  </div>
                  <select className="rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100">
                    <option>Portugues (BR)</option>
                    <option>English</option>
                    <option>Espanol</option>
                  </select>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">Formato de Hora</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Formato de 12 ou 24 horas
                    </p>
                  </div>
                  <select className="rounded-lg border border-gray-300 px-4 py-2 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100">
                    <option>12 horas (AM/PM)</option>
                    <option>24 horas</option>
                  </select>
                </div>
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-slate-100">
                <Palette className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                Aparência
              </h2>

              <div className="mb-4 rounded-xl border border-gray-100 p-4 dark:border-slate-700">
                <p className="font-medium text-gray-900 dark:text-slate-100">Tema</p>
                <p className="text-sm text-gray-500 dark:text-slate-400">
                  Tema ativo: {resolvedTheme === "dark" ? "Escuro" : "Claro"}
                </p>

                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
                  {THEME_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const isSelected = themeMode === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setThemeMode(option.value)}
                        className={`rounded-xl border p-4 text-left transition-all ${
                          isSelected
                            ? "border-blue-400 bg-blue-50 shadow-sm dark:border-sky-500 dark:bg-sky-900/25"
                            : "border-gray-200 hover:border-gray-300 hover:bg-gray-50 dark:border-slate-700 dark:hover:border-slate-500 dark:hover:bg-slate-800"
                        }`}
                        aria-pressed={isSelected}
                      >
                        <div className="mb-2 flex items-center gap-2">
                          <Icon className="h-4 w-4 text-blue-600 dark:text-sky-400" />
                          <span className="font-semibold text-gray-900 dark:text-slate-100">
                            {option.label}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 dark:text-slate-400">
                          {option.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                <div>
                  <p className="font-medium text-gray-900 dark:text-slate-100">Modo Compacto</p>
                  <p className="text-sm text-gray-500 dark:text-slate-400">
                    Reduzir espaçamento nas listas
                  </p>
                </div>
                <label className="relative inline-flex items-center">
                  <input type="checkbox" className="peer sr-only" />
                  <div className="h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:ring-4 peer-focus:ring-blue-300 dark:bg-slate-700"></div>
                </label>
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-slate-100">
                  <Laptop className="h-5 w-5 text-blue-600 dark:text-sky-400" />
                  Sessões e Dispositivos
                </h2>
                <button
                  type="button"
                  onClick={() => void reload()}
                  className="inline-flex items-center gap-2 self-start rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RefreshCcw className="h-4 w-4" />
                  Atualizar lista
                </button>
              </div>

              <p className="mb-4 text-sm text-gray-500 dark:text-slate-400">
                Historico de dispositivos que acessaram sua conta.
              </p>

              {loadingDevices && (
                <div className="rounded-xl border border-gray-200 bg-gray-50 p-6 text-center dark:border-slate-700 dark:bg-slate-800/40">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"></div>
                  <p className="mt-3 text-sm text-gray-600 dark:text-slate-300">
                    Carregando dispositivos...
                  </p>
                </div>
              )}

              {!loadingDevices && devicesError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
                  <p>{devicesError}</p>
                </div>
              )}

              {!loadingDevices && !devicesError && devices.length === 0 && (
                <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center dark:border-slate-700">
                  <p className="font-medium text-gray-700 dark:text-slate-200">
                    Nenhum dispositivo encontrado
                  </p>
                  <p className="mt-1 text-sm text-gray-500 dark:text-slate-400">
                    Quando houver sessões registradas, elas aparecerão aqui.
                  </p>
                </div>
              )}

              {!loadingDevices && !devicesError && devices.length > 0 && (
                <>
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    {devices.map((device) => {
                      const trust = getTrustStyles(device);
                      const TrustIcon = trust.icon;
                      const currentAction = actionLoadingByDevice[device.deviceId];
                      const actionError = actionErrorByDevice[device.deviceId];

                      return (
                        <div
                          key={device.deviceId}
                          className="rounded-xl border border-gray-200 p-4 transition-all hover:shadow-md dark:border-slate-700 dark:bg-slate-800/25"
                        >
                          <div className="mb-3 flex items-start justify-between gap-2">
                            <div>
                              <p className="font-semibold text-gray-900 dark:text-slate-100">
                                {device.deviceName}
                              </p>
                              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                                ID: {device.deviceId}
                              </p>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${trust.badgeClass}`}
                            >
                              <TrustIcon className="h-3.5 w-3.5" />
                              {trust.label}
                            </span>
                          </div>

                          <div className="space-y-2 text-sm text-gray-600 dark:text-slate-300">
                            <p className="flex items-center gap-2">
                              <MapPin className="h-4 w-4 text-gray-400 dark:text-slate-500" />
                              {device.location || "Local nao informado"}
                            </p>
                            <p className="flex items-center gap-2">
                              <Bell className="h-4 w-4 text-gray-400 dark:text-slate-500" />
                              Risco: {device.riskScore}
                            </p>
                            <p className="flex items-center gap-2">
                              <ShieldCheck className="h-4 w-4 text-gray-400 dark:text-slate-500" />
                              Confiança: {device.trustLevel}
                            </p>
                            <p className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-gray-400 dark:text-slate-500" />
                              Ultimo uso: {formatLastUsed(device.lastUsedAt)} (
                              {formatRelativeLastUsed(device.lastUsedAt)})
                            </p>
                          </div>

                          <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {DEVICE_ACTIONS.map((actionConfig) => {
                              const ActionIcon = actionConfig.icon;
                              const isCurrentAction = currentAction === actionConfig.action;

                              return (
                                <button
                                  key={`${device.deviceId}-${actionConfig.action}`}
                                  type="button"
                                  onClick={() => {
                                    void performDeviceAction(device.deviceId, actionConfig.action);
                                  }}
                                  disabled={Boolean(currentAction)}
                                  className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${actionConfig.className}`}
                                >
                                  <ActionIcon className="h-3.5 w-3.5" />
                                  {isCurrentAction
                                    ? getActionLabel(actionConfig.action)
                                    : actionConfig.label}
                                </button>
                              );
                            })}
                          </div>

                          {actionError && (
                            <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 dark:bg-red-900/30 dark:text-red-200">
                              {actionError}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {pagination && (
                    <div className="mt-5 flex items-center justify-between text-sm">
                      <button
                        type="button"
                        onClick={() => setPage((current) => Math.max(current - 1, 0))}
                        disabled={pagination.first}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Anterior
                      </button>
                      <span className="text-gray-600 dark:text-slate-300">
                        Pagina {pagination.number + 1} de {Math.max(pagination.totalPages, 1)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPage((current) => current + 1)}
                        disabled={pagination.last}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Proxima
                      </button>
                    </div>
                  )}
                </>
              )}
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-slate-100">
                <Clock className="h-5 w-5 text-green-600 dark:text-emerald-400" />
                Pomodoro
              </h2>

              <div className="space-y-4">
                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">Duração do Foco</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Duração das sessões de foco
                    </p>
                  </div>
                  <input
                    type="number"
                    defaultValue={25}
                    className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-center focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">Pausa Curta</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Duração das pausas curtas
                    </p>
                  </div>
                  <input
                    type="number"
                    defaultValue={5}
                    className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-center focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">Pausa Longa</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Duração das pausas longas
                    </p>
                  </div>
                  <input
                    type="number"
                    defaultValue={15}
                    className="w-24 rounded-lg border border-gray-300 px-3 py-2 text-center focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">
                      Iniciar Pausas Automaticamente
                    </p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Iniciar pausas automaticamente
                    </p>
                  </div>
                  <label className="relative inline-flex items-center">
                    <input type="checkbox" className="peer sr-only" />
                    <div className="h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:ring-4 peer-focus:ring-blue-300 dark:bg-slate-700"></div>
                  </label>
                </div>
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="rounded-2xl bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900 dark:text-slate-100">
                <Bell className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                Notificacoes
              </h2>

              <div className="space-y-4">
                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">
                      Lembretes de Tarefas
                    </p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Receber notificacoes sobre tarefas vencendo
                    </p>
                  </div>
                  <label className="relative inline-flex items-center">
                    <input type="checkbox" defaultChecked className="peer sr-only" />
                    <div className="h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:ring-4 peer-focus:ring-blue-300 dark:bg-slate-700"></div>
                  </label>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">
                      Alertas do Pomodoro
                    </p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Som quando o timer completar
                    </p>
                  </div>
                  <label className="relative inline-flex items-center">
                    <input type="checkbox" defaultChecked className="peer sr-only" />
                    <div className="h-6 w-11 rounded-full bg-gray-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-blue-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:ring-4 peer-focus:ring-blue-300 dark:bg-slate-700"></div>
                  </label>
                </div>

                <div className="flex flex-col gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-slate-100">Volume do Som</p>
                    <p className="text-sm text-gray-500 dark:text-slate-400">
                      Nível do som de notificação
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Volume2 className="h-5 w-5 text-gray-400 dark:text-slate-500" />
                    <input type="range" min="0" max="100" defaultValue={50} className="w-32" />
                  </div>
                </div>
              </div>
            </motion.section>
          </div>
        </div>
      </div>
    </div>
  );
}
