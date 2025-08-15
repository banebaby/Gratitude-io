import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './useAuth';

export function useAuthPersistence() {
  const { isAuthenticated, user, isLoading } = useAuth();
  const queryClient = useQueryClient();

  // SIMPLIFIED: Only handle cross-tab logout detection
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'logout-event') {
        queryClient.clear();
        window.location.href = '/';
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [queryClient]);

  console.log('[AUTH DEBUG] useAuthPersistence - isAuthenticated:', isAuthenticated, 'isLoading:', isLoading, 'user:', (user as any)?.email || 'none');

  return {
    isAuthenticated,
    user,
    isLoading,
  };
}