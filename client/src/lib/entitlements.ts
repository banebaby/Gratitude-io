import { UserEntitlements } from "@shared/entitlements";
import { apiRequest } from "@/lib/queryClient";

export async function getUserEntitlements(): Promise<UserEntitlements> {
  try {
    const response = await apiRequest('GET', '/api/entitlements');
    return await response.json();
  } catch (error) {
    console.error('Error fetching entitlements:', error);
    // Return free tier entitlements as fallback
    return {
      isPro: false,
      plan: 'free',
      features: {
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
      limits: {
        maxQRCodes: 1,
        maxProfiles: 1,
        maxAnalyticsHistory: 7,
        maxCustomThemes: 0,
        maxTeamMembers: 1,
      },
      customBranding: false,
      advancedAnalytics: false,
      multiplePages: false,
      prioritySupport: false,
      noAds: false,
      unlimitedTips: false,
      tipVerification: false,
    };
  }
}