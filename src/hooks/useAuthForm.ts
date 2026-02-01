import { useState } from "react";
import { useNavigate } from "react-router-dom";

interface UseAuthFormOptions {
  onSuccess?: () => void;
  redirectTo?: string;
}

export function useAuthForm<T extends Record<string, any>>(
  submitFn: (data: T) => Promise<any>,
  options: UseAuthFormOptions = {}
) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(data: T) {
    setLoading(true);
    setError(null);

    try {
      const response = await submitFn(data);
      
      if (options.onSuccess) {
        options.onSuccess();
      }
      
      if (options.redirectTo) {
        navigate(options.redirectTo);
      }
      
      return response;
    } catch (err: any) {
      const errorMessage = 
        err.response?.data?.message || 
        err.message || 
        "Ocorreu um erro inesperado";
      
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  function clearError() {
    setError(null);
  }

  return {
    loading,
    error,
    handleSubmit,
    clearError,
  };
}
