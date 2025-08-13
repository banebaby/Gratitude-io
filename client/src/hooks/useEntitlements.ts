import { useQuery } from "@tanstack/react-query";
import { ProFeatures, UserEntitlements, FREE_TIER_LIMITS } from "@shared/entitlements";

export function useEntitlements() {
  const { data: entitlements, isLoading, error } = useQuery<UserEntitlements>({
    queryKey: ["/api/entitlements"],
    retry: false,
    staleTime: 5000, // Reduced cache time for smoother transitions
    refetchInterval: 10000, // Refetch every 10 seconds to stay in sync
  });

  return {
    entitlements,
    isLoading,
    error,
    isPro: entitlements?.isPro || false,
    features: entitlements?.features || {
      unlimitedQRCodes: false,
      customBranding: false,
      advancedAnalytics: false,
      prioritySupport: false,
      multipleProfiles: false,
      customDomains: false,
      tipVerification: false,
      teamSplit: false,
      nfcIntegration: false,
      walletPass: false,
      unlimitedTips: false,
      noAds: false,
      multiplePages: false,
    },
    limits: entitlements?.limits || {
      maxQRCodes: FREE_TIER_LIMITS.maxQRCodes,
      maxProfiles: FREE_TIER_LIMITS.maxProfiles,
      maxAnalyticsHistory: FREE_TIER_LIMITS.maxAnalyticsHistory,
      maxCustomThemes: FREE_TIER_LIMITS.maxCustomThemes,
      maxTeamMembers: FREE_TIER_LIMITS.maxTeamMembers,
    }
  };
}

// Hook to check if user can access a specific Pro feature
export function useProFeature(feature: keyof ProFeatures) {
  const { features, isLoading } = useEntitlements();
  
  return {
    canAccess: features[feature],
    isLoading,
    upgradeUrl: '/subscribe'
  };
}

// Hook to show upgrade prompts for Pro features
export function useUpgradePrompt() {
  const { isPro } = useEntitlements();
  
  const showUpgradePrompt = (feature: string) => {
    if (isPro) return false;
    
    // You can customize this logic based on your needs
    return !isPro;
  };
  
  return {
    showUpgradePrompt,
    upgradeUrl: '/subscribe'
  };
}