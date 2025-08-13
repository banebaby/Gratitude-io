import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from 'wouter';
import { useEffect } from 'react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireProfile?: boolean;
}

export function ProtectedRoute({ children, requireProfile = false }: ProtectedRouteProps) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  // Get profile data if profile is required
  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['/api/profiles/me'],
    enabled: !!user && requireProfile,
    retry: false,
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation('/');
      return;
    }

    if (requireProfile && !profileLoading && isAuthenticated && !profile) {
      setLocation('/profile-setup');
      return;
    }
  }, [isLoading, isAuthenticated, requireProfile, profileLoading, profile, setLocation]);

  // Show loading while checking authentication or profile
  if (isLoading || (requireProfile && profileLoading)) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      </div>
    );
  }

  // Don't render if not authenticated
  if (!isAuthenticated) {
    return null;
  }

  // Don't render if profile is required but not found
  if (requireProfile && !profile) {
    return null;
  }

  return <>{children}</>;
}