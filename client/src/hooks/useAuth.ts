import { useQuery } from "@tanstack/react-query";
import { getQueryFn } from "@/lib/queryClient";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  plan?: string;
  profileImageUrl?: string;
}

export function useAuth() {
  const { data: user, isLoading, error } = useQuery({
    queryKey: ['/api/auth/user'],
    queryFn: getQueryFn({ on401: "returnNull" }),
    retry: false, // Disable retry to prevent auth loops
    staleTime: 5 * 60 * 1000, // 5 minutes to reduce frequent calls
    refetchOnWindowFocus: false, // Disable automatic refetch
    refetchInterval: false, // Disable automatic refetch
  });

  return {
    user,
    isLoading,
    isAuthenticated: !!user,
    isError: !!error && error.message !== "401: Not authenticated",
  };
}