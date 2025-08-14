import { db } from './db';
import { users, profiles, tips, qrScans, qrCodes } from '@shared/schema';
import { eq } from 'drizzle-orm';
import {
  type User,
  type Profile,
  type Tip,
  type QrScan,
  type QrCode,
  type UserSettings,
  type InsertProfile,
  type InsertTip,
  type InsertQrScan,
  type InsertQrCode,
  type UpsertUser
} from "@shared/schema";

// Simplified storage interface for unified profile system
export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Profile operations - simplified to one profile per user
  getProfile(userId: string): Promise<Profile | undefined>;
  getProfileByHandle(handle: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile>;
  
  // Tip operations
  createTip(tip: InsertTip): Promise<Tip>;
  getTipsByProfile(profileId: string): Promise<Tip[]>;
  getRecentTips(profileId: string, limit?: number): Promise<Tip[]>;
  getRecentTipsPaginated(profileId: string, page?: number, limit?: number): Promise<{
    tips: Tip[];
    totalCount: number;
    totalPages: number;
    currentPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }>;
  getTipStats(profileId: string): Promise<{
    totalEarnings: number;
    totalTips: number;
    averageTip: number;
    thisWeekEarnings: number;
  }>;
  
  // QR scan operations
  createQrScan(scan: InsertQrScan): Promise<QrScan>;
  getQrScansByProfile(profileId: string): Promise<QrScan[]>;
  getQrScanStats(profileId: string): Promise<{
    totalScans: number;
    uniqueVisitors: number;
    conversionRate: number;
  }>;

  // QR code persistence operations
  createQrCode(qrCode: InsertQrCode): Promise<QrCode>;
  getQrCodesByUser(userId: string): Promise<QrCode[]>;
  getQrCodeById(qrCodeId: string): Promise<QrCode | undefined>;
  updateQrCode(qrCodeId: string, updates: Partial<QrCode>): Promise<QrCode>;
  deleteQrCode(qrCodeId: string): Promise<void>;

  // Additional methods needed for complete functionality
  updateTipStatus(tipId: string, status: string, completedAt?: Date): Promise<void>;
  getUserProfiles(userId: string): Promise<Profile[]>;
  getTip(tipId: string): Promise<Tip | undefined>;
  trackEvent(eventData: any): Promise<{ id: string }>;
  trackQRScan(userId: string, metadata: any): Promise<{ id: string }>;
  getQRAnalytics(userId: string): Promise<any>;
  getProfileTips(profileId: string, limit?: number): Promise<Tip[]>;
  trackImpression(data: any): Promise<{ id: string }>;
  getProfileAnalytics(profileId: string): Promise<any>;
  getUserByStripeCustomerId(stripeCustomerId: string): Promise<User | undefined>;

  // Tip verification methods - Production scale
  updateTipVerification(tipId: string, verificationStatus: string, notes?: string, disputeReason?: string, verificationSource?: string): Promise<void>;
  getTipsForVerification(profileId: string): Promise<Tip[]>;
  getVerificationStats(profileId: string): Promise<{
    totalPendingVerification: number;
    verifiedTips: number;
    disputedTips: number;
    verificationRate: number;
    averageVerificationScore: number;
    autoVerifiedCount: number;
    manualVerifiedCount: number;
  }>;
  updateAnalyticsForTip(profileId: string, tip: Tip): Promise<void>;
  recalculateProfileAnalytics(profileId: string): Promise<void>;
  
  // Tip approval/deletion system
  approveTip(tipId: string, approvalSource?: string): Promise<void>;
  deleteTip(tipId: string): Promise<void>;
  getTipsForApproval(profileId: string): Promise<Tip[]>;
  getApprovalStats(profileId: string): Promise<{
    totalPendingReview: number;
    processedTips: number;
    rejectedTips: number;
    processingEfficiency: number;
    monthlyRevenue: number;
    avgTipValue: number;
    paymentMethodBreakdown: { method: string; count: number; amount: number }[];
    totalPendingApproval: number;
    approvedTips: number;
    deletedTips: number;
    approvalRate: number;
    totalVerifiedAmount: number;
    totalPendingAmount: number;
  }>;

  // User settings operations
  getUserSettings(userId: string): Promise<UserSettings | undefined>;
  upsertUserSettings(userId: string, settingsData: Partial<UserSettings>): Promise<UserSettings>;
}

// Memory storage implementation (for development/demo)
export class MemoryStorage implements IStorage {
  private users = new Map<string, User>();
  private profiles = new Map<string, Profile>();
  private tips = new Map<string, Tip>();
  private qrScans = new Map<string, QrScan>();
  private qrCodes = new Map<string, QrCode>();
  private profileAnalytics = new Map<string, any>();

  private generateId() {
    return Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    for (const user of this.users.values()) {
      if (user.email === email) {
        return user;
      }
    }
    return undefined;
  }

  async createUser(userData: InsertUser): Promise<User> {
    const user: User = {
      id: this.generateId(),
      email: userData.email,
      passwordHash: userData.passwordHash,
      firstName: userData.firstName,
      lastName: userData.lastName,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const user = this.users.get(id);
    if (!user) throw new Error('User not found');
    
    const updatedUser = { ...user, ...updates, updatedAt: new Date() };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  // Profile operations
  async getProfile(userId: string): Promise<Profile | undefined> {
    for (const profile of this.profiles.values()) {
      if (profile.userId === userId) {
        return profile;
      }
    }
    return undefined;
  }

  async getProfileByHandle(handle: string): Promise<Profile | undefined> {
    for (const profile of this.profiles.values()) {
      if (profile.handle === handle) {
        return profile;
      }
    }
    return undefined;
  }

  async createProfile(profileData: InsertProfile): Promise<Profile> {
    const profile: Profile = {
      id: this.generateId(),
      userId: profileData.userId,
      handle: profileData.handle,
      firstName: profileData.firstName,
      lastName: profileData.lastName,
      bio: profileData.bio || null,
      workplace: profileData.workplace || null,
      jobTitle: profileData.jobTitle || null,
      venmoHandle: profileData.venmoHandle || null,
      cashappHandle: profileData.cashappHandle || null,
      zelleEmail: profileData.zelleEmail || null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.profiles.set(profile.id, profile);
    return profile;
  }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    const profile = await this.getProfile(userId);
    if (!profile) throw new Error('Profile not found');
    
    const updatedProfile = { ...profile, ...updates, updatedAt: new Date() };
    this.profiles.set(profile.id, updatedProfile);
    return updatedProfile;
  }

  // Tip operations with enhanced analytics
  async createTip(tipData: InsertTip): Promise<Tip> {
    const now = new Date();
    
    // Generate analytics shard key for data partitioning
    const today = now.toISOString().split('T')[0];
    const shardKey = `${today}_${tipData.profileId.slice(-6)}_${tipData.paymentMethod}`;
    
    // Detect device type from user agent (if available)
    const deviceType = this.detectDeviceType(tipData.userAgent || '');
    
    // Determine customer segment based on session data
    const customerSegment = this.determineCustomerSegment(tipData.sessionId);
    
    // Apply seasonal tagging
    const seasonalTag = this.getSeasonalTag(now);
    
    const tip: Tip = {
      id: this.generateId(),
      profileId: tipData.profileId,
      amount: tipData.amount,
      message: tipData.message || null,
      paymentMethod: tipData.paymentMethod,
      paymentIntentId: tipData.paymentIntentId || null,
      status: tipData.status,
      customerName: tipData.customerName || null,
      customerEmail: tipData.customerEmail || null,
      createdAt: now,
      
      // Enhanced timestamp tracking
      tipReceivedAt: now, // When customer submitted tip
      sessionStartedAt: tipData.sessionStartedAt || now, // When they first visited
      paymentProcessedAt: null, // Will be set when payment completes
      
      // Analytics sharding keys
      analyticsShardKey: shardKey,
      geolocation: tipData.geolocation || 'unknown',
      deviceType: deviceType,
      referralSource: tipData.referralSource || 'direct',
      customerSegment: customerSegment,
      seasonalTag: seasonalTag,
      
      // Verification fields
      verificationStatus: 'pending',
      verificationScore: '0',
      verificationSource: 'manual',
    };
    
    this.tips.set(tip.id, tip);
    
    // Update session tracking if QR scan conversion
    if (tipData.sessionId) {
      await this.updateQrScanConversion(tipData.sessionId, tip.id);
    }
    
    // Real-time analytics update
    await this.updateAnalyticsForTip(tip.profileId, tip);
    
    return tip;
  }
  
  // Helper methods for analytics processing
  private detectDeviceType(userAgent: string): string {
    if (/Mobile|Android|iPhone|iPad/.test(userAgent)) return 'mobile';
    if (/Tablet|iPad/.test(userAgent)) return 'tablet';
    return 'desktop';
  }
  
  private determineCustomerSegment(sessionId?: string): string {
    // Check if this session has tipped before
    if (sessionId) {
      const previousTips = Array.from(this.tips.values()).filter(tip => 
        tip.sessionId === sessionId && tip.createdAt < new Date()
      );
      if (previousTips.length > 2) return 'vip';
      if (previousTips.length > 0) return 'returning';
    }
    return 'new';
  }
  
  private getSeasonalTag(date: Date): string {
    const hour = date.getHours();
    const day = date.getDay();
    const month = date.getMonth();
    
    // Holiday seasons
    if (month === 11 || month === 0) return 'holiday_season';
    if (month === 9) return 'halloween';
    if (month === 1) return 'valentines';
    
    // Weekend patterns
    if (day === 0 || day === 6) return 'weekend';
    
    // Rush hour patterns
    if ((hour >= 11 && hour <= 14) || (hour >= 17 && hour <= 21)) return 'rush_hour';
    
    // Late night
    if (hour >= 22 || hour <= 5) return 'late_night';
    
    return 'regular';
  }
  
  private async updateQrScanConversion(sessionId: string, tipId: string): Promise<void> {
    // Mark QR scan as converted for analytics
    const scans = Array.from(this.qrScans.values()).filter(scan => 
      scan.sessionId === sessionId && !scan.convertedToTip
    );
    
    for (const scan of scans) {
      const updatedScan = {
        ...scan,
        convertedToTip: true,
        tipId: tipId
      };
      this.qrScans.set(scan.id, updatedScan);
    }
  }

  async getTipsByProfile(profileId: string): Promise<Tip[]> {
    const tips = Array.from(this.tips.values()).filter(tip => tip.profileId === profileId);
    return tips.sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getRecentTips(profileId: string, limit = 3): Promise<Tip[]> {
    const tips = Array.from(this.tips.values()).filter(tip => 
      tip.profileId === profileId && 
      tip.status === 'approved' // Only show approved tips
    );
    return tips.sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0)).slice(0, limit);
  }

  async getRecentTipsPaginated(profileId: string, page = 1, limit = 5): Promise<{
    tips: Tip[];
    totalCount: number;
    totalPages: number;
    currentPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }> {
    const allTips = Array.from(this.tips.values()).filter(tip => 
      tip.profileId === profileId && 
      tip.status === 'approved' // Only show approved tips
    );
    
    const sortedTips = allTips.sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
    const totalCount = sortedTips.length;
    const totalPages = Math.ceil(totalCount / limit);
    const startIndex = (page - 1) * limit;
    const endIndex = startIndex + limit;
    const paginatedTips = sortedTips.slice(startIndex, endIndex);

    return {
      tips: paginatedTips,
      totalCount,
      totalPages,
      currentPage: page,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    };
  }

  async getTipStats(profileId: string): Promise<{
    totalEarnings: number;
    totalTips: number;
    averageTip: number;
    thisWeekEarnings: number;
  }> {
    const tips = await this.getTipsByProfile(profileId);
    
    // Only count approved and verified tips in earnings calculations
    const approvedTips = tips.filter(tip => 
      tip.status === 'approved' && 
      tip.verificationStatus === 'verified'
    );
    
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const totalEarnings = approvedTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0);
    const totalTips = approvedTips.length;
    const averageTip = totalTips > 0 ? totalEarnings / totalTips : 0;
    
    const thisWeekTips = approvedTips.filter(tip => tip.createdAt >= oneWeekAgo);
    const thisWeekEarnings = thisWeekTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0);

    return {
      totalEarnings,
      totalTips,
      averageTip,
      thisWeekEarnings,
    };
  }

  // QR scan operations
  async createQrScan(scanData: InsertQrScan): Promise<QrScan> {
    const scan: QrScan = {
      id: this.generateId(),
      profileId: scanData.profileId,
      ipHash: scanData.ipHash,
      userAgent: scanData.userAgent || null,
      scannedAt: new Date(),
    };
    this.qrScans.set(scan.id, scan);
    return scan;
  }

  async getQrScansByProfile(profileId: string): Promise<QrScan[]> {
    const scans = Array.from(this.qrScans.values()).filter(scan => scan.profileId === profileId);
    return scans.sort((a, b) => b.scannedAt.getTime() - a.scannedAt.getTime());
  }

  async getQrScanStats(profileId: string): Promise<{
    totalScans: number;
    uniqueVisitors: number;
    conversionRate: number;
  }> {
    const scans = await this.getQrScansByProfile(profileId);
    const allTips = await this.getTipsByProfile(profileId);
    // Only count verified and approved tips for conversion rate
    const verifiedTips = allTips.filter(tip => 
      tip.verificationStatus === 'verified' && 
      tip.status === 'approved'
    );
    
    const totalScans = scans.length;
    const uniqueIps = new Set(scans.map(scan => scan.ipHash));
    const uniqueVisitors = uniqueIps.size;
    // Cap conversion rate at 100% to prevent unrealistic values
    const conversionRate = totalScans > 0 ? Math.min((verifiedTips.length / totalScans) * 100, 100) : 0;

    return {
      totalScans,
      uniqueVisitors,
      conversionRate,
    };
  }

  // Additional methods implementation
  async updateTipStatus(tipId: string, status: string, completedAt?: Date): Promise<void> {
    const tip = this.tips.get(tipId);
    if (tip) {
      tip.status = status;
      if (completedAt) {
        tip.createdAt = completedAt;
      }
      this.tips.set(tipId, tip);
    }
  }

  async getUserProfiles(userId: string): Promise<Profile[]> {
    const profiles = Array.from(this.profiles.values()).filter(profile => profile.userId === userId);
    return profiles;
  }

  async getTip(tipId: string): Promise<Tip | undefined> {
    return this.tips.get(tipId);
  }
  
  async updateTip(tipId: string, updates: Partial<Tip>): Promise<void> {
    const tip = this.tips.get(tipId);
    if (tip) {
      this.tips.set(tipId, { ...tip, ...updates });
    }
  }

  async trackEvent(eventData: any): Promise<{ id: string }> {
    const eventId = this.generateId();
    // Store event data - simplified implementation
    return { id: eventId };
  }

  async trackQRScan(userId: string, metadata: any): Promise<{ id: string }> {
    const scan: QrScan = {
      id: this.generateId(),
      createdAt: new Date(),
      profileId: userId,
      referrer: metadata.referrer || null,
      ipHash: metadata.ipHash || null,
      sessionId: metadata.sessionId || null,
      userAgent: metadata.userAgent || null,
      convertedToTip: false,
      tipId: null,
    };
    this.qrScans.set(scan.id, scan);
    return { id: scan.id };
  }

  async getQRAnalytics(userId: string): Promise<any> {
    const scans = Array.from(this.qrScans.values()).filter(scan => scan.profileId === userId);
    const tips = Array.from(this.tips.values()).filter(tip => tip.profileId === userId);
    
    return {
      scans: scans.length,
      lastScanned: scans.length > 0 ? scans[scans.length - 1].createdAt : null,
      locations: [], // Would be populated with real geolocation data
      devices: [], // Would be populated with device type analysis
      conversions: tips.length,
      conversionRate: scans.length > 0 ? (tips.length / scans.length) * 100 : 0
    };
  }

  async getProfileTips(profileId: string, limit: number = 100): Promise<Tip[]> {
    const tips = await this.getTipsByProfile(profileId);
    return tips.slice(0, limit);
  }

  async trackImpression(data: any): Promise<{ id: string }> {
    const impressionId = this.generateId();
    // Store impression data - simplified implementation
    return { id: impressionId };
  }

  async getProfileAnalytics(profileId: string): Promise<any> {
    const tips = await this.getTipsByProfile(profileId);
    const scans = await this.getQrScansByProfile(profileId);
    
    return {
      totalTips: tips.length,
      totalEarnings: tips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0),
      totalScans: scans.length,
      conversionRate: scans.length > 0 ? (tips.length / scans.length) * 100 : 0
    };
  }

  async getUserByStripeCustomerId(stripeCustomerId: string): Promise<User | undefined> {
    for (const user of this.users.values()) {
      if (user.stripeCustomerId === stripeCustomerId) {
        return user;
      }
    }
    return undefined;
  }

  // Tip verification methods
  async updateTipVerification(tipId: string, verificationStatus: string, notes?: string, disputeReason?: string, verificationSource?: string): Promise<void> {
    const tip = this.tips.get(tipId);
    if (!tip) throw new Error('Tip not found');
    
    const oldStatus = tip.verificationStatus;
    
    // Update tip with verification data and production scale tracking
    const updatedTip = {
      ...tip,
      verificationStatus,
      verificationNotes: notes || null,
      disputeReason: disputeReason || null,
      verifiedAt: new Date(),
      verificationSource: verificationSource || 'manual',
      verificationScore: this.calculateVerificationScore(verificationStatus, verificationSource || 'manual'),
      originalPaymentRef: tip.originalPaymentRef || tip.paymentIntentId
    };
    
    this.tips.set(tipId, updatedTip);
    
    // Real-time analytics update when verification status changes
    if (oldStatus !== verificationStatus) {
      await this.recalculateProfileAnalytics(tip.profileId);
    }
  }

  private calculateVerificationScore(status: string, source: string): string {
    if (status === 'verified') {
      return source === 'auto_stripe' ? '95' : '85';
    } else if (status === 'disputed') {
      return '25';
    } else if (status === 'not_received') {
      return '0';
    }
    return '50'; // pending or unknown
  }

  async getTipsForVerification(profileId: string): Promise<Tip[]> {
    const allTips = Array.from(this.tips.values());
    return allTips.filter(tip => 
      tip.profileId === profileId && 
      tip.status === 'completed' && 
      (!tip.verificationStatus || tip.verificationStatus === 'pending')
    ).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getVerificationStats(profileId: string): Promise<{
    totalPendingVerification: number;
    verifiedTips: number;
    disputedTips: number;
    verificationRate: number;
    averageVerificationScore: number;
    autoVerifiedCount: number;
    manualVerifiedCount: number;
  }> {
    const allTips = Array.from(this.tips.values()).filter(tip => tip.profileId === profileId);
    const completedTips = allTips.filter(tip => tip.status === 'completed');
    
    const pendingVerification = completedTips.filter(tip => 
      !tip.verificationStatus || tip.verificationStatus === 'pending'
    ).length;
    
    const verifiedTips = completedTips.filter(tip => 
      tip.verificationStatus === 'verified'
    ).length;
    
    const disputedTips = completedTips.filter(tip => 
      tip.verificationStatus === 'disputed' || tip.verificationStatus === 'not_received'
    ).length;
    
    const autoVerifiedCount = completedTips.filter(tip =>
      tip.verificationSource === 'auto_stripe' || tip.verificationSource === 'auto_webhook'
    ).length;
    
    const manualVerifiedCount = completedTips.filter(tip =>
      tip.verificationSource === 'manual' && tip.verificationStatus === 'verified'
    ).length;
    
    const verificationRate = completedTips.length > 0 
      ? ((verifiedTips + disputedTips) / completedTips.length) * 100 
      : 0;
    
    // Calculate average verification score
    const scoresWithValues = completedTips.filter(tip => tip.verificationScore && parseFloat(tip.verificationScore) > 0);
    const averageVerificationScore = scoresWithValues.length > 0
      ? scoresWithValues.reduce((sum, tip) => sum + parseFloat(tip.verificationScore || '0'), 0) / scoresWithValues.length
      : 0;
    
    return {
      totalPendingVerification: pendingVerification,
      verifiedTips,
      disputedTips,
      verificationRate,
      averageVerificationScore,
      autoVerifiedCount,
      manualVerifiedCount
    };
  }

  // Production scale analytics integration
  async updateAnalyticsForTip(profileId: string, tip: Tip): Promise<void> {
    // Real-time analytics update for immediate dashboard synchronization
    await this.recalculateProfileAnalytics(profileId);
  }

  async recalculateProfileAnalytics(profileId: string): Promise<void> {
    const allTips = Array.from(this.tips.values()).filter(tip => tip.profileId === profileId);
    const completedTips = allTips.filter(tip => tip.status === 'completed');
    
    // Calculate verified earnings - only count verified tips in main totals
    const verifiedTips = completedTips.filter(tip => tip.verificationStatus === 'verified');
    const verifiedAmount = verifiedTips.reduce((sum, tip) => sum + parseFloat(tip.amount), 0);
    
    // Calculate unverified pending amount 
    const pendingTips = completedTips.filter(tip => tip.verificationStatus === 'pending');
    const pendingAmount = pendingTips.reduce((sum, tip) => sum + parseFloat(tip.amount), 0);
    
    // Store analytics data that dashboard can use for accurate math
    const analyticsData = {
      profileId,
      totalVerifiedTips: verifiedTips.length,
      totalVerifiedAmount: verifiedAmount,
      totalPendingTips: pendingTips.length,
      totalPendingAmount: pendingAmount,
      lastUpdated: new Date()
    };
    
    // Update the analytics cache for real-time dashboard access
    this.profileAnalytics.set(profileId, analyticsData);
  }

  // QR code operations
  async createQrCode(qrCode: InsertQrCode): Promise<QrCode> {
    const newQrCode: QrCode = {
      id: this.generateId(),
      userId: qrCode.userId,
      profileId: qrCode.profileId,
      name: qrCode.name,
      size: qrCode.size,
      preset: qrCode.preset,
      customOptions: qrCode.customOptions || {},
      url: qrCode.url,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.qrCodes.set(newQrCode.id, newQrCode);
    return newQrCode;
  }

  async getQrCodesByUser(userId: string): Promise<QrCode[]> {
    const codes = Array.from(this.qrCodes.values()).filter(qr => qr.userId === userId && qr.isActive);
    return codes.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getQrCodeById(qrCodeId: string): Promise<QrCode | undefined> {
    return this.qrCodes.get(qrCodeId);
  }

  async updateQrCode(qrCodeId: string, updates: Partial<QrCode>): Promise<QrCode> {
    const existing = this.qrCodes.get(qrCodeId);
    if (!existing) throw new Error('QR code not found');
    
    const updated = { ...existing, ...updates, updatedAt: new Date() };
    this.qrCodes.set(qrCodeId, updated);
    return updated;
  }

  async deleteQrCode(qrCodeId: string): Promise<void> {
    const existing = this.qrCodes.get(qrCodeId);
    if (existing) {
      existing.isActive = false;
      existing.updatedAt = new Date();
      this.qrCodes.set(qrCodeId, existing);
    }
  }

  // Tip approval/deletion methods  
  async approveTip(tipId: string, approvalSource?: string): Promise<void> {
    const tip = this.tips.get(tipId);
    if (!tip) return;
    
    const updatedTip = {
      ...tip,
      status: 'approved',
      approvedAt: new Date(),
      approvalSource: approvalSource || 'manual'
    };
    this.tips.set(tipId, updatedTip);
    
    // Update analytics
    await this.recalculateProfileAnalytics(tip.profileId);
  }

  async deleteTip(tipId: string): Promise<void> {
    const tip = this.tips.get(tipId);
    if (!tip) return;

    const updatedTip = {
      ...tip,
      status: 'deleted',
      deletedAt: new Date()
    };
    this.tips.set(tipId, updatedTip);
    
    await this.recalculateProfileAnalytics(tip.profileId);
  }

  async getTipsForApproval(profileId: string): Promise<Tip[]> {
    const tips = Array.from(this.tips.values());
    return tips.filter(tip => 
      tip.profileId === profileId && 
      tip.status === 'completed' && 
      !tip.approvedAt && 
      !tip.deletedAt
    ).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getApprovalStats(profileId: string): Promise<{
    totalPendingReview: number;
    processedTips: number;
    rejectedTips: number;
    processingEfficiency: number;
    monthlyRevenue: number;
    avgTipValue: number;
    paymentMethodBreakdown: { method: string; count: number; amount: number }[];
    totalPendingApproval: number;
    approvedTips: number;
    deletedTips: number;
    approvalRate: number;
    totalVerifiedAmount: number;
    totalPendingAmount: number;
  }> {
    const allTips = Array.from(this.tips.values()).filter(tip => tip.profileId === profileId);
    
    const totalPendingReview = allTips.filter(tip => 
      tip.status === 'completed' && !tip.approvedAt && !tip.deletedAt
    ).length;
    
    const processedTips = allTips.filter(tip => tip.approvedAt).length;
    const rejectedTips = allTips.filter(tip => tip.deletedAt).length;
    
    const totalProcessed = processedTips + rejectedTips;
    const processingEfficiency = totalProcessed > 0 ? (processedTips / totalProcessed) * 100 : 100;
    
    // Monthly revenue calculation
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    const verifiedApprovedTips = allTips.filter(tip => 
      tip.verificationStatus === 'verified' && 
      tip.approvedAt &&
      new Date(tip.createdAt || '') >= monthAgo
    );
    const monthlyRevenue = verifiedApprovedTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0);
    
    const avgTipValue = allTips.length > 0 ? 
      Math.round((allTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0) / allTips.length) * 100) / 100 : 0;
    
    // Payment method breakdown
    const paymentMethods = ['venmo', 'cashapp', 'zelle', 'stripe'];
    const paymentMethodBreakdown = paymentMethods.map(method => {
      const methodTips = allTips.filter(tip => tip.paymentMethod === method);
      return {
        method,
        count: methodTips.length,
        amount: methodTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0)
      };
    });
    
    const totalPendingApproval = totalPendingReview;
    const approvedTips = processedTips;
    const deletedTips = rejectedTips;
    const approvalRate = totalProcessed > 0 ? (approvedTips / totalProcessed) * 100 : 100;
    const totalVerifiedAmount = verifiedApprovedTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0);
    const totalPendingAmount = allTips
      .filter(tip => tip.status === 'completed' && !tip.approvedAt && !tip.deletedAt)
      .reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0);

    return {
      totalPendingReview,
      processedTips,
      rejectedTips,
      processingEfficiency,
      monthlyRevenue,
      avgTipValue,
      paymentMethodBreakdown,
      totalPendingApproval,
      approvedTips,
      deletedTips,
      approvalRate,
      totalVerifiedAmount,
      totalPendingAmount
    };
  }
}

// Export storage instance using the DatabaseStorage class defined above
import { DatabaseStorage } from './database-storage';
export const storage = new DatabaseStorage();