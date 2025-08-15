import { QueryClient, QueryFunction } from "@tanstack/react-query";

// Global 401 handler state
let isRedirecting = false;

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    // Handle 401 globally as per AUTH-REFRESH-LOCKDOWN playbook
    if (res.status === 401 && !isRedirecting) {
      isRedirecting = true;
      
      // Clear auth-related queries from client if available
      if (typeof window !== 'undefined' && (window as any).queryClient) {
        (window as any).queryClient.removeQueries({ queryKey: ['/api/auth/user'] });
        (window as any).queryClient.removeQueries({ queryKey: ['/api/auth/session'] });
        (window as any).queryClient.removeQueries({ queryKey: ['/api/entitlements'] });
      }
      
      // Store current path for return after login
      const currentPath = window.location.pathname + window.location.search;
      if (currentPath !== '/login') {
        const returnTo = encodeURIComponent(currentPath);
        window.location.href = `/login?return_to=${returnTo}`;
      } else {
        window.location.href = '/login';
      }
      
      // Reset redirect flag after navigation
      setTimeout(() => { isRedirecting = false; }, 1000);
    }
    
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
  options?: RequestInit
): Promise<Response> {
  // Get user's timezone for accurate analytics
  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  
  const headers: Record<string, string> = {
    'X-User-Timezone': userTimezone, // Send timezone with every request for analytics
  };
  
  // Only set Content-Type for JSON data, not for FormData
  if (data && !(data instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  // Merge with any additional headers from options
  const finalHeaders = { ...headers, ...options?.headers };

  const res = await fetch(url, {
    method,
    headers: finalHeaders,
    body: data instanceof FormData ? data : (data ? JSON.stringify(data) : undefined),
    credentials: "include", // This sends cookies automatically
    ...options,
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    // Get user's timezone for accurate analytics
    const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    
    const res = await fetch(queryKey.join("/") as string, {
      credentials: "include", // This sends cookies automatically
      headers: {
        'X-User-Timezone': userTimezone, // Send timezone with every request for analytics
      },
    });

    if (unauthorizedBehavior === "returnNull" && res.status === 401) {
      return null;
    }

    await throwIfResNotOk(res);
    return await res.json();
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: 30 * 1000, // Refresh every 30 seconds for multi-user real-time updates
      refetchOnWindowFocus: true, // Refetch when user switches back to tab
      staleTime: 30 * 1000, // 30 seconds stale time for real-time multi-user analytics
      gcTime: 5 * 60 * 1000, // 5 minutes garbage collection
      retry: 1, // Retry once for network errors
    },
    mutations: {
      retry: false,
    },
  },
});

// Make queryClient available globally for 401 handler
if (typeof window !== 'undefined') {
  (window as any).queryClient = queryClient;
}
