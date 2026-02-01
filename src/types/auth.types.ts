/**
 * Tipos e interfaces compartilhados para autenticação
 */

export type Goal = "foco" | "relaxar" | "ambos";

export interface GoalOption {
  id: Goal;
  label: string;
  description: string;
  icon: any;
}

export interface LoginFormData {
  email: string;
  senha: string;
}

export interface RegisterFormData {
  nome: string;
  email: string;
  senha: string;
  objetivo?: Goal;
}
