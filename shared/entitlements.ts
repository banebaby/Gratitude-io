// Unified Entitlements Interface - Single Source of Truth
export interface ProFeatures {
  unlimitedQRCodes: boolean;
  customBranding: boolean;
  advancedAnalytics: boolean;
  prioritySupport: boolean;
  multipleProfiles: boolean;
  customDomains: boolean;
  tipVerification: boolean;
  teamSplit: boolean;
  nfcIntegration: boolean;
  walletPass: boolean;
  unlimitedTips: boolean;
  noAds: boolean;
  multiplePages: boolean;
}

// Legacy interface for backward compatibility
export interface Entitlements {
  customBranding: boolean;
  advancedAnalytics: boolean;
  multiplePages: boolean;
  prioritySupport: boolean;
  noAds: boolean;
  unlimitedTips: boolean;
  tipVerification: boolean;
}

export type UserPlanType = 'free' | 'pro';

export interface UserPlan {
  id: string;
  plan: UserPlanType;
  stripeSubscriptionId?: string;
  subscriptionStatus?: 'incomplete' | 'active' | 'trialing' | 'canceled' | 'past_due' | 'paused';
  trialEndsAt?: Date;
  currentPeriodEnd?: Date;
}

export interface UserEntitlements {
  isPro: boolean;
  plan: UserPlanType;
  subscriptionStatus?: string;
  subscriptionExpiresAt?: string;
  features: ProFeatures;
  limits: {
    maxQRCodes: number;
    maxProfiles: number;
    maxAnalyticsHistory: number;
    maxCustomThemes: number;
    maxTeamMembers: number;
  };
  // Legacy format for backward compatibility
  customBranding: boolean;
  advancedAnalytics: boolean;
  multiplePages: boolean;
  prioritySupport: boolean;
  noAds: boolean;
  unlimitedTips: boolean;
  tipVerification: boolean;
}

export interface SubscriptionDetails {
  hasActiveSubscription: boolean;
  isInTrial: boolean;
  isTrialExpired: boolean;
  shouldShowUpgrade: boolean;
  trialDaysRemaining: number;
  subscriptionMessage: string;
}

export function getSubscriptionDetails(userPlan: UserPlan): SubscriptionDetails {
  const now = new Date();
  const isInTrial = userPlan.subscriptionStatus === 'trialing' || 
    (userPlan.trialEndsAt && now < userPlan.trialEndsAt);
  
  const isTrialExpired = !!(userPlan.trialEndsAt && now >= userPlan.trialEndsAt);
  const hasActiveSubscription = !!(userPlan.subscriptionStatus === 'active' || isInTrial);
  
  const trialDaysRemaining = userPlan.trialEndsAt 
    ? Math.max(0, Math.ceil((userPlan.trialEndsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  const shouldShowUpgrade = !hasActiveSubscription || 
    (userPlan.plan === 'free' && userPlan.subscriptionStatus !== 'active');

  let subscriptionMessage = '';
  if (isInTrial && trialDaysRemaining > 0) {
    subscriptionMessage = `${trialDaysRemaining} days left in trial`;
  } else if (isTrialExpired) {
    subscriptionMessage = 'Trial expired - upgrade to continue Pro features';
  } else if (userPlan.subscriptionStatus === 'active') {
    subscriptionMessage = 'Pro subscription active';
  } else if (userPlan.subscriptionStatus === 'canceled') {
    subscriptionMessage = 'Subscription canceled';
  } else {
    subscriptionMessage = 'Free plan';
  }

  return {
    hasActiveSubscription,
    isInTrial: !!isInTrial,
    isTrialExpired,
    shouldShowUpgrade: !!shouldShowUpgrade,
    trialDaysRemaining,
    subscriptionMessage
  };
}

// Free tier limits for consistent enforcement
export const FREE_TIER_LIMITS = {
  maxQRCodes: 1,
  maxProfiles: 1,
  maxAnalyticsHistory: 7,
  maxCustomThemes: 0,
  maxTeamMembers: 1,
  qrSizeLimit: 256, // pixels
} as const;

// Pro tier features configuration
export const PRO_FEATURES_CONFIG: ProFeatures = {
  unlimitedQRCodes: true,
  customBranding: true,
  advancedAnalytics: true,
  prioritySupport: true,
  multipleProfiles: true,
  customDomains: true,
  tipVerification: true,
  teamSplit: true,
  nfcIntegration: true,
  walletPass: true,
  unlimitedTips: true,
  noAds: true,
  multiplePages: true,
} as const;

export function getEntitlements(userPlan: UserPlan): Entitlements {
  const { hasActiveSubscription } = getSubscriptionDetails(userPlan);
  const isPro = userPlan.plan === 'pro' && hasActiveSubscription;

  return {
    customBranding: isPro,
    advancedAnalytics: isPro,
    multiplePages: isPro,
    prioritySupport: isPro,
    noAds: isPro,
    unlimitedTips: isPro,
    tipVerification: isPro
  };
}

export function getUserEntitlements(userPlan: UserPlan): UserEntitlements {
  const { hasActiveSubscription } = getSubscriptionDetails(userPlan);
  const isPro = userPlan.plan === 'pro' && hasActiveSubscription;
  
  const features: ProFeatures = isPro ? PRO_FEATURES_CONFIG : {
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
  };

  const limits = isPro ? {
    maxQRCodes: -1, // unlimited
    maxProfiles: -1, // unlimited
    maxAnalyticsHistory: -1, // unlimited
    maxCustomThemes: -1, // unlimited
    maxTeamMembers: -1, // unlimited
  } : {
    maxQRCodes: FREE_TIER_LIMITS.maxQRCodes,
    maxProfiles: FREE_TIER_LIMITS.maxProfiles,
    maxAnalyticsHistory: FREE_TIER_LIMITS.maxAnalyticsHistory,
    maxCustomThemes: FREE_TIER_LIMITS.maxCustomThemes,
    maxTeamMembers: FREE_TIER_LIMITS.maxTeamMembers,
  };

  return {
    isPro,
    plan: userPlan.plan,
    subscriptionStatus: userPlan.subscriptionStatus,
    subscriptionExpiresAt: userPlan.currentPeriodEnd?.toISOString(),
    features,
    limits,
    // Legacy fields for backward compatibility
    customBranding: isPro,
    advancedAnalytics: isPro,
    multiplePages: isPro,
    prioritySupport: isPro,
    noAds: isPro,
    unlimitedTips: isPro,
    tipVerification: isPro,
  };
}

export function shouldShowAds(userPlan: UserPlan): boolean {
  const entitlements = getEntitlements(userPlan);
  return !entitlements.noAds;
}