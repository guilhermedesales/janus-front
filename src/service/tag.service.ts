import { api } from './api';
import type { CreateTagDTO, PageableResponse, Tag } from '../types/focus.types';

export interface TagListParams {
  search?: string;
  page?: number;
  size?: number;
}

function normalizeTag(tag: Partial<Tag> & { name?: string; color?: string }): Tag {
  return {
    id: tag.id ?? '',
    nome: tag.nome ?? tag.name ?? '',
    cor: tag.cor ?? tag.color,
  };
}

function normalizePageableTags(payload: unknown): PageableResponse<Tag> {
  if (Array.isArray(payload)) {
    const content = payload.map((item) => normalizeTag(item as Partial<Tag> & { name?: string; color?: string }));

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

  const data = (payload ?? {}) as Partial<PageableResponse<unknown>>;
  const content = Array.isArray(data.content)
    ? data.content.map((item) => normalizeTag(item as Partial<Tag> & { name?: string; color?: string }))
    : [];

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

async function requestWithFallback(
  requestBuilders: Array<() => Promise<{ data: unknown }>>,
): Promise<unknown> {
  let lastError: unknown;

  for (let index = 0; index < requestBuilders.length; index += 1) {
    const requestBuilder = requestBuilders[index];

    try {
      const response = await requestBuilder();
      return response.data;
    } catch (error) {
      lastError = error;

      const statusCode = (error as { response?: { status?: number } }).response?.status;
      if (statusCode && ![404, 405].includes(statusCode)) {
        throw error;
      }
    }
  }

  throw lastError ?? new Error('Nao foi possivel executar a operacao de tags.');
}

export const tagService = {
  async getTags(params: TagListParams = { page: 0, size: 100 }): Promise<PageableResponse<Tag>> {
    const response = await api.get('/tags', { params });
    return normalizePageableTags(response.data);
  },

  async createTag(data: CreateTagDTO): Promise<Tag> {
    const response = await api.post('/tags', data);
    return normalizeTag(response.data as Partial<Tag> & { name?: string; color?: string });
  },

  async updateTag(tagId: string, data: CreateTagDTO): Promise<Tag> {
    const payload = await requestWithFallback([
      () => api.put(`/tags/${tagId}`, data),
      () => api.put(`/tags/atualizar/${tagId}`, data),
      () => api.patch(`/tags/${tagId}`, data),
      () => api.patch(`/tags/atualizar/${tagId}`, data),
    ]);

    return normalizeTag(payload as Partial<Tag> & { name?: string; color?: string });
  },

  async deleteTag(tagId: string): Promise<void> {
    await requestWithFallback([
      () => api.delete(`/tags/${tagId}`),
      () => api.delete(`/tags/deletar/${tagId}`),
      () => api.delete(`/tags/remover/${tagId}`),
    ]);
  },
};
