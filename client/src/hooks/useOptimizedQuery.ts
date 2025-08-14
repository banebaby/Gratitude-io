import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { useAuth } from './useAuth';

interface OptimizedQueryOptions {
  endpoint: string;
  queryKey: (string | number | boolean)[];
  enabled?: boolean;
  staleTime?: number;
  retry?: number;
  refetchOnWindowFocus?: boolean;
}

export function useOptimizedQuery<T>({
  endpoint,
  queryKey,
  enabled = true,
  staleTime = 0, // Changed from 60000 to 0 for always fresh data
  retry = 1,
  refetchOnWindowFocus = true, // Changed to true for auto-refresh
}: OptimizedQueryOptions) {
  const { isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  // Optimized query function with proper error handling
  const queryFn = useCallback(async (): Promise<T> => {
    const response = await fetch(endpoint, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error: ${response.status} ${errorText}`);
    }

    return response.json();
  }, [endpoint]);

  // Use query with optimizations
  const query = useQuery({
    queryKey,
    queryFn,
    enabled: isAuthenticated && enabled,
    staleTime,
    retry,
    refetchOnWindowFocus,
  });

  // Prefetch function for performance
  const prefetch = useCallback(() => {
    queryClient.prefetchQuery({
      queryKey,
      queryFn,
      staleTime,
    });
  }, [queryClient, queryKey, queryFn, staleTime]);

  // Invalidate function
  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey });
  }, [queryClient, queryKey]);

  // Memoized result
  return useMemo(
    () => ({
      ...query,
      prefetch,
      invalidate,
    }),
    [query, prefetch, invalidate]
  );
}

// Performance monitoring hook
export function usePerformanceMetrics() {
  const queryClient = useQueryClient();

  const getQueryStats = useCallback(() => {
    const queryCache = queryClient.getQueryCache();
    const queries = queryCache.getAll();
    
    return {
      totalQueries: queries.length,
      staleQueries: queries.filter(q => q.isStale()).length,
      loadingQueries: queries.filter(q => q.state.status === 'pending').length,
      errorQueries: queries.filter(q => q.state.status === 'error').length,
      cacheSize: queries.length,
    };
  }, [queryClient]);

  return { getQueryStats };
}