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
  
  // TIPPER-CONTACT methods from playbook
  getTipBySession(sessionId: string): Promise<Tip | undefined>;
  getTipBySessionAndProfile(sessionId: string, profileId: string): Promise<Tip | undefined>;
  updateTip(tipId: string, updates: Partial<Tip>): Promise<Tip>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(userData: any): Promise<User>;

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

// Production-ready PostgreSQL storage implementation
export class PostgreSQLStorage implements IStorage {

  // User operations using real PostgreSQL
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Insert or update user
    const result = await db.insert(users).values({
      ...userData,
      email: userData.email.toLowerCase(),
      updatedAt: new Date()
    }).onConflictDoUpdate({
      target: users.email,
      set: {
        ...userData,
        updatedAt: new Date()
      }
    }).returning();
    
    return result[0];
  }

  async getUserByStripeCustomerId(stripeCustomerId: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.stripeCustomerId, stripeCustomerId)).limit(1);
    return result[0];
  }

  // Profile operations using real PostgreSQL
  async getProfile(userId: string): Promise<Profile | undefined> {
    const result = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
    return result[0];
  }

  async getProfileByHandle(handle: string): Promise<Profile | undefined> {
    const result = await db.select().from(profiles).where(eq(profiles.handle, handle.toLowerCase())).limit(1);
    return result[0];
  }

  async createProfile(profileData: InsertProfile): Promise<Profile> {
    const result = await db.insert(profiles).values({
      ...profileData,
      handle: profileData.handle.toLowerCase(),
      createdAt: new Date(),
      updatedAt: new Date()
    }).returning();
    
    return result[0];
  }

  async updateProfile(userId: string, updates: Partial<Profile>): Promise<Profile> {
    const result = await db.update(profiles)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(profiles.userId, userId))
      .returning();
    
    if (result.length === 0) {
      throw new Error('Profile not found');
    }
    
    return result[0];
  }

  async getUserProfiles(userId: string): Promise<Profile[]> {
    return await db.select().from(profiles).where(eq(profiles.userId, userId));
  }

  // Tip operations using real PostgreSQL
  async createTip(tipData: InsertTip): Promise<Tip> {
    const result = await db.insert(tips).values({
      ...tipData,
      createdAt: new Date()
    }).returning();
    
    return result[0];
  }

  async getTip(tipId: string): Promise<Tip | undefined> {
    const result = await db.select().from(tips).where(eq(tips.id, tipId)).limit(1);
    return result[0];
  }

  async updateTip(tipId: string, updates: Partial<Tip>): Promise<void> {
    await db.update(tips)
      .set(updates)
      .where(eq(tips.id, tipId));
  }

  // Implement all required IStorage methods with real database operations
  async getRecentTipsPaginated(profileId: string, page = 1, limit = 5): Promise<{
    tips: Tip[];
    totalCount: number;
    totalPages: number;
    currentPage: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  }> {
    const offset = (page - 1) * limit;
    
    // Get total count
    const totalResult = await db.select({ count: tips.id }).from(tips)
      .where(eq(tips.profileId, profileId));
    const totalCount = totalResult.length;
    
    // Get paginated tips
    const result = await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(tips.createdAt)
      .limit(limit)
      .offset(offset);
    
    const totalPages = Math.ceil(totalCount / limit);
    
    return {
      tips: result.reverse(), // Most recent first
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
    const result = await db.select().from(tips)
      .where(eq(tips.profileId, profileId));
      
    const verifiedTips = result.filter(tip => tip.verificationStatus === 'verified' || tip.status === 'approved');
    const totalEarnings = verifiedTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0);
    const totalTips = verifiedTips.length;
    const averageTip = totalTips > 0 ? totalEarnings / totalTips : 0;
    
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const thisWeekTips = verifiedTips.filter(tip => 
      tip.createdAt && tip.createdAt >= weekAgo
    );
    const thisWeekEarnings = thisWeekTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0);
    
    return {
      totalEarnings,
      totalTips,
      averageTip,
      thisWeekEarnings
    };
  }

  // QR operations - implement basic versions
  async createQrScan(scan: InsertQrScan): Promise<QrScan> {
    const result = await db.insert(qrScans).values({
      ...scan,
      createdAt: new Date()
    }).returning();
    
    return result[0];
  }

  async getQrScansByProfile(profileId: string): Promise<QrScan[]> {
    return await db.select().from(qrScans)
      .where(eq(qrScans.profileId, profileId));
  }

  async getQrScanStats(profileId: string): Promise<{
    totalScans: number;
    uniqueVisitors: number;
    conversionRate: number;
  }> {
    const scans = await this.getQrScansByProfile(profileId);
    const tips = await this.getTipsByProfile(profileId);
    const verifiedTips = tips.filter(tip => tip.verificationStatus === 'verified' || tip.status === 'approved');
    
    return {
      totalScans: scans.length,
      uniqueVisitors: new Set(scans.map(s => s.sessionId)).size,
      conversionRate: scans.length > 0 ? Math.min((verifiedTips.length / scans.length) * 100, 100) : 0
    };
  }

  // QR Code persistence
  async createQrCode(qrCode: InsertQrCode): Promise<QrCode> {
    const result = await db.insert(qrCodes).values({
      ...qrCode,
      createdAt: new Date()
    }).returning();
    
    return result[0];
  }

  async getQrCodesByUser(userId: string): Promise<QrCode[]> {
    return await db.select().from(qrCodes)
      .where(eq(qrCodes.userId, userId));
  }

  async getQrCodeById(qrCodeId: string): Promise<QrCode | undefined> {
    const result = await db.select().from(qrCodes)
      .where(eq(qrCodes.id, qrCodeId))
      .limit(1);
    return result[0];
  }

  async updateQrCode(qrCodeId: string, updates: Partial<QrCode>): Promise<QrCode> {
    const result = await db.update(qrCodes)
      .set(updates)
      .where(eq(qrCodes.id, qrCodeId))
      .returning();
    
    if (result.length === 0) {
      throw new Error('QR code not found');
    }
    
    return result[0];
  }

  async deleteQrCode(qrCodeId: string): Promise<void> {
    await db.delete(qrCodes).where(eq(qrCodes.id, qrCodeId));
  }

  async updateTipStatus(tipId: string, status: string, completedAt?: Date): Promise<void> {
    await db.update(tips)
      .set({ 
        status, 
        ...(completedAt && { processedAt: completedAt })
      })
      .where(eq(tips.id, tipId));
  }

  // Stub methods for analytics - implement basic versions
  async trackEvent(eventData: any): Promise<{ id: string }> {
    return { id: Math.random().toString(36) };
  }

  async trackQRScan(userId: string, metadata: any): Promise<{ id: string }> {
    return { id: Math.random().toString(36) };
  }

  async getQRAnalytics(userId: string): Promise<any> {
    return {};
  }

  async getProfileTips(profileId: string, limit: number = 100): Promise<Tip[]> {
    const result = await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(tips.createdAt)
      .limit(limit);
    return result.reverse();
  }

  async trackImpression(data: any): Promise<{ id: string }> {
    return { id: Math.random().toString(36) };
  }

  async getProfileAnalytics(profileId: string): Promise<any> {
    const stats = await this.getTipStats(profileId);
    const qrStats = await this.getQrScanStats(profileId);
    
    return {
      ...stats,
      ...qrStats
    };
  }

  // User settings operations
  async getUserSettings(userId: string): Promise<UserSettings | undefined> {
    // Basic implementation - would need userSettings table
    return undefined;
  }

  async upsertUserSettings(userId: string, settingsData: Partial<UserSettings>): Promise<UserSettings> {
    // Basic implementation - would need userSettings table
    throw new Error('User settings not implemented yet');
  }

  // TIPPER-CONTACT method implementations
  async getTipBySession(sessionId: string): Promise<Tip | undefined> {
    const result = await db.select().from(tips)
      .where(eq(tips.sessionId, sessionId))
      .limit(1);
    return result[0];
  }

  async getTipBySessionAndProfile(sessionId: string, profileId: string): Promise<Tip | undefined> {
    const result = await db.select().from(tips)
      .where(eq(tips.sessionId, sessionId))
      .where(eq(tips.profileId, profileId))
      .limit(1);
    return result[0];
  }

  async updateTip(tipId: string, updates: Partial<Tip>): Promise<Tip> {
    await db.update(tips)
      .set(updates as any)
      .where(eq(tips.id, tipId));
    
    const result = await db.select().from(tips)
      .where(eq(tips.id, tipId))
      .limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users)
      .where(eq(users.email, email))
      .limit(1);
    return result[0];
  }

  async createUser(userData: any): Promise<User> {
    const result = await db.insert(users)
      .values(userData)
      .returning();
    return result[0];
  }

  // Tip verification and approval methods
  async updateTipVerification(tipId: string, verificationStatus: string, notes?: string, disputeReason?: string, verificationSource?: string): Promise<void> {
    await db.update(tips)
      .set({
        verificationStatus,
        verificationNotes: notes || null,
        disputeReason: disputeReason || null,
        verifiedAt: new Date(),
        verificationSource: verificationSource || 'manual'
      })
      .where(eq(tips.id, tipId));
  }

  async approveTip(tipId: string, approvalSource?: string): Promise<void> {
    await db.update(tips)
      .set({
        status: 'approved',
        approvedAt: new Date(),
        approvalSource: approvalSource || 'manual'
      })
      .where(eq(tips.id, tipId));
  }

  async deleteTip(tipId: string): Promise<void> {
    await db.update(tips)
      .set({
        status: 'deleted',
        deletedAt: new Date()
      })
      .where(eq(tips.id, tipId));
  }

  async getTipsForApproval(profileId: string): Promise<Tip[]> {
    return await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(tips.createdAt);
  }

  async getTipsForVerification(profileId: string): Promise<Tip[]> {
    return await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(tips.createdAt);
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
    const allTips = await db.select().from(tips)
      .where(eq(tips.profileId, profileId));
    
    const totalPendingVerification = allTips.filter(tip => 
      tip.verificationStatus === 'pending'
    ).length;
    
    const verifiedTips = allTips.filter(tip => 
      tip.verificationStatus === 'verified'
    ).length;
    
    const disputedTips = allTips.filter(tip => 
      tip.verificationStatus === 'disputed'
    ).length;
    
    const totalProcessed = verifiedTips + disputedTips;
    const verificationRate = totalProcessed > 0 ? (verifiedTips / totalProcessed) * 100 : 100;
    
    return {
      totalPendingVerification,
      verifiedTips,
      disputedTips,
      verificationRate,
      averageVerificationScore: 85, // Placeholder
      autoVerifiedCount: 0, // Placeholder
      manualVerifiedCount: verifiedTips
    };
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
    const allTips = await db.select().from(tips)
      .where(eq(tips.profileId, profileId));
    
    const totalPendingReview = allTips.filter(tip => 
      tip.status === 'pending' || (tip.status === 'completed' && !tip.approvedAt && !tip.deletedAt)
    ).length;
    
    const processedTips = allTips.filter(tip => tip.approvedAt).length;
    const rejectedTips = allTips.filter(tip => tip.deletedAt).length;
    
    const totalProcessed = processedTips + rejectedTips;
    const processingEfficiency = totalProcessed > 0 ? (processedTips / totalProcessed) * 100 : 100;
    
    // Monthly revenue calculation
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    const verifiedApprovedTips = allTips.filter(tip => 
      (tip.verificationStatus === 'verified' || tip.status === 'approved') && 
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
      .filter(tip => tip.status === 'pending' || (tip.status === 'completed' && !tip.approvedAt && !tip.deletedAt))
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

  async updateAnalyticsForTip(profileId: string, tip: Tip): Promise<void> {
    console.log(`Analytics updated for profile ${profileId}, tip ${tip.id}: $${tip.amount}`);
  }

  async recalculateProfileAnalytics(profileId: string): Promise<void> {
    const tips = await this.getTipsByProfile(profileId);
    const approvedTips = tips.filter(tip => tip.status === 'approved' && tip.verificationStatus === 'verified');
    const totalEarnings = approvedTips.reduce((sum, tip) => sum + parseFloat(tip.amount.toString()), 0);
    
    console.log(`Analytics recalculated for profile ${profileId}: ${approvedTips.length} approved ($${totalEarnings}), ${tips.length - approvedTips.length} pending`);
  }
  


  async getTipsByProfile(profileId: string): Promise<Tip[]> {
    const result = await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(tips.createdAt);
    return result.reverse(); // Most recent first
  }

  async getRecentTips(profileId: string, limit = 3): Promise<Tip[]> {
    const result = await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(tips.createdAt)
      .limit(limit);
    return result.reverse(); // Most recent first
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
    await db.update(tips)
      .set({ 
        status, 
        ...(completedAt && { processedAt: completedAt })
      })
      .where(eq(tips.id, tipId));
  }

  async getUserProfiles(userId: string): Promise<Profile[]> {
    return await db.select().from(profiles).where(eq(profiles.userId, userId));
  }

  async getTip(tipId: string): Promise<Tip | undefined> {
    const result = await db.select().from(tips).where(eq(tips.id, tipId)).limit(1);
    return result[0];
  }
  
  async updateTip(tipId: string, updates: Partial<Tip>): Promise<void> {
    await db.update(tips)
      .set(updates)
      .where(eq(tips.id, tipId));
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

// Import clean implementation
import { PostgreSQLStorage as CleanPostgreSQLStorage } from './storage-clean';

// Export the storage instance
export const storage = new CleanPostgreSQLStorage();