import { useCallback, useEffect, useState } from 'react';
import type { CreateTagDTO, PageableResponse, Tag } from '../types/focus.types';
import { getApiErrorMessage } from '../service/api';
import { tagService } from '../service/tag.service';
import { useDebouncedValue } from './useDebouncedValue';

interface UseTagsOptions {
  search?: string;
  initialPage?: number;
  initialSize?: number;
  debounceMs?: number;
  enabled?: boolean;
}

export function useTags(options: UseTagsOptions = {}) {
  const {
    search,
    initialPage = 0,
    initialSize = 100,
    debounceMs = 350,
    enabled = true,
  } = options;

  const [page, setPage] = useState(initialPage);
  const [size] = useState(initialSize);
  const [tags, setTags] = useState<Tag[]>([]);
  const [tagsPage, setTagsPage] = useState<PageableResponse<Tag> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search?.trim() ?? '', debounceMs);

  const fetchTags = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const data = await tagService.getTags({
        page,
        size,
        search: debouncedSearch || undefined,
      });

      setTags(data.content);
      setTagsPage(data);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel carregar as tags.'));
      console.error('Erro ao carregar tags:', requestError);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, enabled, page, size]);

  useEffect(() => {
    void fetchTags();
  }, [fetchTags]);

  const createTag = async (payload: CreateTagDTO): Promise<Tag | null> => {
    try {
      const createdTag = await tagService.createTag(payload);
      await fetchTags();
      return createdTag;
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel criar a tag.'));
      console.error('Erro ao criar tag:', requestError);
      return null;
    }
  };

  const updateTag = async (tagId: string, payload: CreateTagDTO): Promise<Tag | null> => {
    try {
      const updatedTag = await tagService.updateTag(tagId, payload);
      await fetchTags();
      return updatedTag;
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel atualizar a tag.'));
      console.error('Erro ao atualizar tag:', requestError);
      return null;
    }
  };

  const deleteTag = async (tagId: string): Promise<boolean> => {
    try {
      await tagService.deleteTag(tagId);
      await fetchTags();
      return true;
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel remover a tag.'));
      console.error('Erro ao remover tag:', requestError);
      return false;
    }
  };

  return {
    tags,
    pagination: tagsPage,
    loading,
    error,
    page,
    size,
    setPage,
    createTag,
    updateTag,
    deleteTag,
    refetch: fetchTags,
  };
}
