import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useEffect } from "react";
import SpiralLoader from "./SpiralLoader";

interface SessionUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  plan?: string;
  profileImageUrl?: string;
}

interface SessionResponse {
  user: SessionUser;
  session: {
    expiresAtIso: string;
  };
}

interface AuthGateProps {
  children: React.ReactNode;
}

export function AuthGate({ children }: AuthGateProps) {
  const [, navigate] = useLocation();

  // Bootstrap session check - blocks all rendering until resolved
  const { data, isLoading, error } = useQuery<SessionResponse>({
    queryKey: ['/api/auth/session'],
    retry: 0, // No retries - fail fast
    staleTime: 0, // Always check server
    refetchOnWindowFocus: false,
    refetchInterval: false,
  });

  useEffect(() => {
    // If session check fails with 401, redirect to login
    if (error && error.message.includes('401')) {
      const currentPath = window.location.pathname + window.location.search;
      if (currentPath !== '/login') {
        const returnTo = encodeURIComponent(currentPath);
        navigate(`/login?return_to=${returnTo}`);
      }
    }
  }, [error, navigate]);

  // Show loader while checking session - no login UI, no dashboard UI
  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="flex flex-col items-center space-y-4">
          <SpiralLoader size="lg" />
          <p className="text-white/70 text-sm">Verifying session...</p>
        </div>
      </div>
    );
  }

  // If session check failed, don't render protected content
  if (error || !data?.user) {
    return null;
  }

  // Session valid - render protected content
  return <>{children}</>;
}