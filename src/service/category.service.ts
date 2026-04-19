import { api } from './api';
import type {
  Category,
  CreateCategoryDTO,
  CategoryListParams,
  PageableResponse,
} from '../types/focus.types';

const DEFAULT_CATEGORY_COLOR = '#3B82F6';
const DEFAULT_CATEGORY_ICON = 'Target';

function normalizeCategory(category: Partial<Category>): Category {
  return {
    id: category.id ?? '',
    nome: category.nome ?? '',
    desc: category.desc,
    cor: category.cor ?? DEFAULT_CATEGORY_COLOR,
    icon: category.icon ?? DEFAULT_CATEGORY_ICON,
    tarefas: category.tarefas,
  };
}

function normalizePageableCategories(payload: unknown): PageableResponse<Category> {
  if (Array.isArray(payload)) {
    const content = payload.map((item) => normalizeCategory(item as Partial<Category>));

    return {
      content,
      last: true,
      totalElements: content.length,
      totalPages: 1,
      size: content.length,
      number: 0,
      numberOfElements: content.length,
      first: true,
      empty: content.length === 0,
    };
  }

  const data = (payload ?? {}) as Partial<PageableResponse<Partial<Category>>>;
  const content = Array.isArray(data.content) ? data.content.map(normalizeCategory) : [];

  return {
    content,
    pageable: data.pageable,
    last: data.last ?? true,
    totalElements: data.totalElements ?? content.length,
    totalPages: data.totalPages ?? 1,
    size: data.size ?? content.length,
    number: data.number ?? 0,
    sort: data.sort,
    numberOfElements: data.numberOfElements ?? content.length,
    first: data.first ?? true,
    empty: data.empty ?? content.length === 0,
  };
}

export const categoryService = {
  // Get categories (paginated)
  async getCategories(
    params: CategoryListParams = { page: 0, size: 100, sort: 'nome' },
  ): Promise<PageableResponse<Category>> {
    const response = await api.get('/categorias/listar', { params });
    return normalizePageableCategories(response.data);
  },

  // Get a single category by ID (with tasks)
  async getCategoryById(id: string): Promise<Category | null> {
    try {
      const response = await api.get(`/categorias/buscar/${id}`);
      return normalizeCategory(response.data as Partial<Category>);
    } catch {
      return null;
    }
  },

  // Create a new category
  async createCategory(data: CreateCategoryDTO): Promise<Category> {
    const response = await api.post('/categorias/criar', data);
    return normalizeCategory(response.data as Partial<Category>);
  },

  // Update a category
  async updateCategory(id: string, data: CreateCategoryDTO): Promise<Category> {
    const response = await api.put(`/categorias/atualizar/${id}`, data);
    return normalizeCategory(response.data as Partial<Category>);
  },

  // Delete a category
  async deleteCategory(id: string): Promise<boolean> {
    try {
      await api.delete(`/categorias/deletar/${id}`);
      return true;
    } catch {
      return false;
    }
  },
};
