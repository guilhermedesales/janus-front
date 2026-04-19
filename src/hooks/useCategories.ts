import { useCallback, useEffect, useState } from 'react';
import type {
  Category,
  CreateCategoryDTO,
  PageableResponse,
} from '../types/focus.types';
import { categoryService } from '../service/category.service';
import { getApiErrorMessage } from '../service/api';

interface UseCategoriesOptions {
  initialPage?: number;
  initialSize?: number;
  initialSort?: string;
}

export function useCategories(options: UseCategoriesOptions = {}) {
  const [page, setPage] = useState(options.initialPage ?? 0);
  const [size] = useState(options.initialSize ?? 100);
  const [sort, setSort] = useState(options.initialSort ?? 'nome');

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesPage, setCategoriesPage] = useState<PageableResponse<Category> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await categoryService.getCategories({ page, size, sort });
      setCategories(data.content);
      setCategoriesPage(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel carregar as categorias.'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [page, size, sort]);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const createCategory = async (data: CreateCategoryDTO): Promise<Category | null> => {
    try {
      const newCategory = await categoryService.createCategory(data);
      await fetchCategories();
      return newCategory;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel criar a categoria.'));
      console.error(err);
      return null;
    }
  };

  const updateCategory = async (id: string, data: CreateCategoryDTO): Promise<Category | null> => {
    try {
      const updatedCategory = await categoryService.updateCategory(id, data);
      await fetchCategories();
      return updatedCategory;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel atualizar a categoria.'));
      console.error(err);
      return null;
    }
  };

  const deleteCategory = async (id: string): Promise<boolean> => {
    try {
      const success = await categoryService.deleteCategory(id);
      if (success) {
        await fetchCategories();
      }
      return success;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel remover a categoria.'));
      console.error(err);
      return false;
    }
  };

  return {
    categories,
    pagination: categoriesPage,
    loading,
    error,
    page,
    size,
    sort,
    setPage,
    setSort,
    createCategory,
    updateCategory,
    deleteCategory,
    refetch: fetchCategories,
  };
}
