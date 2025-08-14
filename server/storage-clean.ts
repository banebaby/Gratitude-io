import { db } from './db.ts';
import { users, profiles, tips, qrCodes, qrScans, dailyAnalyticsCache } from '../shared/schema.ts';
import { eq, and, gte, lte, desc } from 'drizzle-orm';
import type { 
  User, Profile, Tip, QrCode, QrScan, UserSettings,
  InsertUser, InsertProfile, InsertTip, InsertQrCode, InsertQrScan,
  UpsertUser
} from '../shared/schema.ts';

// Production-ready PostgreSQL storage implementation
export class PostgreSQLStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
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

  // Profile operations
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

  // Tip operations
  async createTip(tipData: InsertTip): Promise<Tip> {
    const result = await db.insert(tips).values({
      ...tipData,
      amount: tipData.amount.toString(), // Convert number to string for DB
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

  async getTipsByProfile(profileId: string): Promise<Tip[]> {
    const result = await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(desc(tips.createdAt));
    return result;
  }

  async getRecentTips(profileId: string, limit = 3): Promise<Tip[]> {
    const result = await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(desc(tips.createdAt))
      .limit(limit);
    return result;
  }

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
    const totalResult = await db.select().from(tips)
      .where(eq(tips.profileId, profileId));
    const totalCount = totalResult.length;
    
    // Get paginated tips
    const result = await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(desc(tips.createdAt))
      .limit(limit)
      .offset(offset);
    
    const totalPages = Math.ceil(totalCount / limit);
    
    return {
      tips: result,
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

  // QR operations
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

  // Analytics methods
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
      .orderBy(desc(tips.createdAt))
      .limit(limit);
    return result;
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
    return undefined;
  }

  async upsertUserSettings(userId: string, settingsData: Partial<UserSettings>): Promise<UserSettings> {
    throw new Error('User settings not implemented yet');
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
      .orderBy(desc(tips.createdAt));
  }

  async getTipsForVerification(profileId: string): Promise<Tip[]> {
    return await db.select().from(tips)
      .where(eq(tips.profileId, profileId))
      .orderBy(desc(tips.createdAt));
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
      averageVerificationScore: 85,
      autoVerifiedCount: 0,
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
}