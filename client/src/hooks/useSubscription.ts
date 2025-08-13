import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

// Combined subscription and entitlements hook for faster Pro account loading
export function useProAccount() {
  const subscriptionQuery = useQuery({
    queryKey: ['/api/subscription/status'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/subscription/status');
      if (!response.ok) throw new Error('Failed to fetch subscription');
      return response.json();
    },
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });

  const entitlementsQuery = useQuery({
    queryKey: ['/api/entitlements'],
    queryFn: async () => {
      const response = await apiRequest('GET', '/api/entitlements');
      if (!response.ok) throw new Error('Failed to fetch entitlements');
      return response.json();
    },
    staleTime: 3 * 60 * 1000,
    gcTime: 8 * 60 * 1000,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    enabled: subscriptionQuery.data?.plan === 'pro', // Only fetch if Pro
  });

  const isLoading = subscriptionQuery.isLoading || entitlementsQuery.isLoading;
  const subscription = subscriptionQuery.data;
  const entitlements = entitlementsQuery.data;
  
  const isPro = subscription?.plan === 'pro' && subscription?.status === 'active';
  const hasProFeatures = isPro && entitlements?.tipVerification;

  return {
    subscription,
    entitlements,
    isLoading,
    isPro,
    hasProFeatures,
    isAuthenticated: !!subscription,
    refetchAll: () => {
      subscriptionQuery.refetch();
      entitlementsQuery.refetch();
    }
  };
}

export interface SubscriptionStatus {
  plan: 'free' | 'pro';
  status: 'incomplete' | 'active' | 'trialing' | 'canceled' | 'past_due' | 'paused';
  subscriptionStatus: string | null;
  currentPeriodEnd?: number;
  trialEndsAt?: string;
  isInTrial?: boolean;
  trialDaysRemaining?: number;
  shouldShowUpgrade?: boolean;
  subscriptionMessage?: string;
}

export interface Entitlements {
  customBranding: boolean;
  advancedAnalytics: boolean;
  multiplePages: boolean;
  prioritySupport: boolean;
  noAds: boolean;
  unlimitedTips: boolean;
  tipVerification: boolean;
}

export function useSubscription() {
  const queryClient = useQueryClient();

  const {
    data: subscription,
    isLoading,
    error,
    refetch
  } = useQuery({
    queryKey: ['/api/subscription/status'],
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', '/api/subscription/status');
        if (!response.ok) {
          // Default to free tier if API fails
          return { 
            plan: 'free', 
            status: 'incomplete', 
            subscriptionStatus: null,
            shouldShowUpgrade: true,
            subscriptionMessage: 'Free plan'
          } as SubscriptionStatus;
        }
        return response.json() as Promise<SubscriptionStatus>;
      } catch {
        // Default to free tier on error
        return { 
          plan: 'free', 
          status: 'incomplete', 
          subscriptionStatus: null,
          shouldShowUpgrade: true,
          subscriptionMessage: 'Free plan'
        } as SubscriptionStatus;
      }
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - faster refresh for Pro status
    gcTime: 5 * 60 * 1000, // 5 minutes - optimized cache
    refetchInterval: false, // Disable automatic refetching to reduce load
    refetchOnWindowFocus: false, // Prevent refetch on focus for better performance
  });

  const cancelSubscriptionMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/subscription/cancel');
      if (!response.ok) {
        throw new Error('Failed to cancel subscription');
      }
      return response.json();
    },
    onSuccess: () => {
      // Invalidate and refetch subscription status
      queryClient.invalidateQueries({ queryKey: ['/api/subscription/status'] });
    },
  });

  // Enhanced subscription status checks
  const isInTrial = subscription?.isInTrial || false;
  const hasActiveSubscription = subscription?.status === 'active' || isInTrial;
  const isPro = subscription?.plan === 'pro' && hasActiveSubscription;
  const isFree = !isPro;
  const shouldShowUpgrade = subscription?.shouldShowUpgrade ?? true;
  const isCancelled = subscription?.status === 'canceled';
  const trialDaysRemaining = subscription?.trialDaysRemaining || 0;

  return {
    subscription: subscription || { 
      plan: 'free', 
      status: 'incomplete', 
      subscriptionStatus: null,
      shouldShowUpgrade: true,
      subscriptionMessage: 'Free plan'
    },
    isLoading,
    error,
    isPro,
    isFree,
    isInTrial,
    hasActiveSubscription,
    shouldShowUpgrade,
    isCancelled,
    trialDaysRemaining,
    subscriptionMessage: subscription?.subscriptionMessage || 'Free plan',
    refetch,
    cancelSubscription: cancelSubscriptionMutation.mutate,
    isCancelling: cancelSubscriptionMutation.isPending,
  };
}

// Enhanced entitlements hook with optimized loading
export function useEntitlements() {
  const { data: entitlements, isLoading } = useQuery({
    queryKey: ['/api/entitlements'],
    queryFn: async () => {
      try {
        const response = await apiRequest('GET', '/api/entitlements');
        if (!response.ok) {
          // Default to free entitlements
          return {
            customBranding: false,
            advancedAnalytics: false,
            multiplePages: false,
            prioritySupport: false,
            noAds: false,
            unlimitedTips: false,
            tipVerification: false,
          } as Entitlements;
        }
        return response.json() as Promise<Entitlements>;
      } catch {
        return {
          customBranding: false,
          advancedAnalytics: false,
          multiplePages: false,
          prioritySupport: false,
          noAds: false,
          unlimitedTips: false,
          tipVerification: false,
        } as Entitlements;
      }
    },
    staleTime: 3 * 60 * 1000, // 3 minutes - optimized for Pro feature checks
    gcTime: 8 * 60 * 1000, // 8 minutes
    refetchInterval: false,
    refetchOnWindowFocus: false,
  });

  const defaultEntitlements: Entitlements = {
    customBranding: false,
    advancedAnalytics: false,
    multiplePages: false,
    prioritySupport: false,
    noAds: false,
    unlimitedTips: false,
    tipVerification: false,
  };

  return {
    entitlements: entitlements || defaultEntitlements,
    isLoading,
    // Helper methods for specific feature checks
    canAccess: (feature: keyof Entitlements) => {
      return entitlements?.[feature] || false;
    },
    hasProAccess: entitlements?.customBranding || false,
    shouldShowAds: !entitlements?.noAds,
  };
}

// Legacy compatibility hook
export function useProAccess() {
  const { isPro, isLoading } = useSubscription();
  const { entitlements } = useEntitlements();
  
  return {
    hasProAccess: isPro,
    isLoading,
    canAccess: (feature: keyof Entitlements) => {
      return entitlements[feature];
    }
  };
}