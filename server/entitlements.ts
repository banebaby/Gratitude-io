import type { User } from '@shared/schema';
import { ProFeatures, getUserEntitlements, UserPlan } from '@shared/entitlements';

// Convert User to UserPlan for entitlements processing
function userToUserPlan(user: User): UserPlan {
  return {
    id: user.id,
    plan: user.plan as 'free' | 'pro',
    stripeSubscriptionId: user.stripeSubscriptionId || undefined,
    subscriptionStatus: user.subscriptionStatus as any || undefined,
    trialEndsAt: undefined, // Not used in current schema
    currentPeriodEnd: user.subscriptionExpiresAt || undefined,
  };
}

// Check if user has Pro subscription
export function isProUser(user: User): boolean {
  if (!user) return false;
  
  const userPlan = userToUserPlan(user);
  const entitlements = getUserEntitlements(userPlan);
  return entitlements.isPro;
}

// Get Pro features for user - now uses unified entitlements system
export function getProFeatures(user: User): ProFeatures {
  if (!user) {
    return {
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
  }
  
  const userPlan = userToUserPlan(user);
  const entitlements = getUserEntitlements(userPlan);
  return entitlements.features;
}

// Get feature limits for user - now uses unified entitlements system
export function getFeatureLimits(user: User) {
  if (!user) {
    return {
      maxQRCodes: 1,
      maxProfiles: 1,
      maxAnalyticsHistory: 7,
      maxCustomThemes: 0,
      maxTeamMembers: 1,
    };
  }
  
  const userPlan = userToUserPlan(user);
  const entitlements = getUserEntitlements(userPlan);
  return entitlements.limits;
}

// Check if user can access a specific feature
export function canAccessFeature(user: User, feature: keyof ProFeatures): boolean {
  const proFeatures = getProFeatures(user);
  return proFeatures[feature];
}

// Middleware to check Pro access
export function requireProFeature(feature: keyof ProFeatures) {
  return (req: any, res: any, next: any) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (!canAccessFeature(req.user, feature)) {
      return res.status(403).json({ 
        error: 'Pro subscription required',
        feature,
        upgradeUrl: '/subscribe'
      });
    }
    
    next();
  };
}