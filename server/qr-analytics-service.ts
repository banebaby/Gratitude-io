import { eq, desc, and, sql, count, countDistinct } from 'drizzle-orm';
import { db } from './db';
import { qrScans, tips, profiles } from '@shared/schema';

/**
 * Enhanced QR Analytics Service for Production-Scale User Isolation
 * 
 * This service provides scalable QR code tracking and analytics with:
 * - Proper user isolation through profileId indexing
 * - Optimized database queries for 1000+ users
 * - Cached analytics calculations
 * - Real-time conversion tracking
 */
export class QRAnalyticsService {
  private cache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes cache

  /**
   * Track QR scan with enhanced user isolation and session management
   */
  async trackQRScan(profileId: string, scanData: {
    sessionId?: string;
    ipHash?: string;
    userAgent?: string;
    referrer?: string;
    deviceInfo?: any;
    location?: string;
  }): Promise<{ id: string; sessionId: string }> {
    // Generate unique session ID for proper tracking
    const sessionId = scanData.sessionId || `qr_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Insert scan record with proper user isolation
    const result = await db.insert(qrScans).values({
      profileId,
      sessionId,
      ipHash: scanData.ipHash || null,
      userAgent: scanData.userAgent || null,
      referrer: scanData.referrer || null,
      convertedToTip: false,
      tipId: null,
      createdAt: new Date()
    }).returning();

    // Invalidate analytics cache for this user
    this.invalidateUserCache(profileId);

    return { 
      id: result[0].id, 
      sessionId 
    };
  }

  /**
   * Mark QR scan as converted to tip - critical for accurate conversion tracking
   */
  async markScanAsConverted(profileId: string, sessionId: string, tipId: string): Promise<void> {
    await db.update(qrScans)
      .set({ 
        convertedToTip: true, 
        tipId 
      })
      .where(and(
        eq(qrScans.profileId, profileId),
        eq(qrScans.sessionId, sessionId)
      ));

    // Invalidate cache since conversion data changed
    this.invalidateUserCache(profileId);
  }

  /**
   * Get comprehensive QR analytics for a user with caching for scalability
   */
  async getQRAnalytics(profileId: string): Promise<{
    totalScans: number;
    uniqueVisitors: number;
    conversionRate: number;
    peakHours: Array<{ hour: number; scans: number }>;
    deviceBreakdown: Array<{ device: string; count: number }>;
    recentScans: Array<{
      id: string;
      timestamp: Date;
      converted: boolean;
      deviceInfo: string;
    }>;
    conversionFunnel: {
      scans: number;
      uniqueSessions: number;
      conversions: number;
      conversionRate: number;
    };
  }> {
    const cacheKey = `qr_analytics_${profileId}`;
    const cached = this.cache.get(cacheKey);
    
    // Return cached data if still valid
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    // Fetch all analytics data with optimized queries
    const [scanStats, peakHours, recentScans, conversionData] = await Promise.all([
      this.getBasicScanStats(profileId),
      this.getPeakHourAnalytics(profileId),
      this.getRecentScanActivity(profileId),
      this.getConversionFunnel(profileId)
    ]);

    const analytics = {
      ...scanStats,
      peakHours,
      deviceBreakdown: this.extractDeviceBreakdown(recentScans),
      recentScans: recentScans.slice(0, 20), // Limit to recent 20
      conversionFunnel: conversionData
    };

    // Cache the results
    this.cache.set(cacheKey, {
      data: analytics,
      timestamp: Date.now()
    });

    return analytics;
  }

  /**
   * Get basic scan statistics optimized for user isolation
   */
  private async getBasicScanStats(profileId: string) {
    const [totalScans, uniqueVisitors, conversions] = await Promise.all([
      // Total scans for this user
      db.select({ count: count() })
        .from(qrScans)
        .where(eq(qrScans.profileId, profileId)),
      
      // Unique visitors (by session) - handle NULL sessions properly
      db.select({ count: countDistinct(qrScans.sessionId) })
        .from(qrScans)
        .where(and(
          eq(qrScans.profileId, profileId),
          sql`${qrScans.sessionId} IS NOT NULL`
        )),
      
      // Successful conversions
      db.select({ count: count() })
        .from(qrScans)
        .where(and(
          eq(qrScans.profileId, profileId),
          eq(qrScans.convertedToTip, true)
        ))
    ]);

    const totalScansCount = totalScans[0]?.count || 0;
    const uniqueVisitorsCount = uniqueVisitors[0]?.count || 0;
    const conversionsCount = conversions[0]?.count || 0;

    // Fix conversion rate calculation - ensure it's accurate
    const conversionRate = totalScansCount > 0 ? Number(((conversionsCount / totalScansCount) * 100).toFixed(2)) : 0;
    
    return {
      totalScans: totalScansCount,
      uniqueVisitors: uniqueVisitorsCount,
      conversionRate: Math.min(conversionRate, 100) // Cap at 100%
    };
  }

  /**
   * Get peak hour analytics for optimization insights
   */
  private async getPeakHourAnalytics(profileId: string) {
    const result = await db.select({
      hour: sql<number>`EXTRACT(HOUR FROM ${qrScans.createdAt})`,
      count: count()
    })
    .from(qrScans)
    .where(eq(qrScans.profileId, profileId))
    .groupBy(sql`EXTRACT(HOUR FROM ${qrScans.createdAt})`)
    .orderBy(sql`count DESC`)
    .limit(24);

    return result.map(row => ({
      hour: row.hour,
      scans: row.count
    }));
  }

  /**
   * Get recent scan activity for dashboard display
   */
  private async getRecentScanActivity(profileId: string) {
    const scans = await db.select({
      id: qrScans.id,
      createdAt: qrScans.createdAt,
      convertedToTip: qrScans.convertedToTip,
      userAgent: qrScans.userAgent,
      sessionId: qrScans.sessionId
    })
    .from(qrScans)
    .where(eq(qrScans.profileId, profileId))
    .orderBy(desc(qrScans.createdAt))
    .limit(50);

    return scans.map(scan => ({
      id: scan.id,
      timestamp: scan.createdAt || new Date(),
      converted: scan.convertedToTip || false,
      deviceInfo: this.parseDeviceInfo(scan.userAgent || '')
    }));
  }

  /**
   * Get detailed conversion funnel analytics
   */
  private async getConversionFunnel(profileId: string) {
    const [scansResult, conversionsResult] = await Promise.all([
      db.select({
        totalScans: count(),
        uniqueSessions: countDistinct(qrScans.sessionId)
      })
      .from(qrScans)
      .where(and(
        eq(qrScans.profileId, profileId),
        sql`${qrScans.sessionId} IS NOT NULL`
      )),
      
      db.select({ conversions: count() })
      .from(qrScans)
      .where(and(
        eq(qrScans.profileId, profileId),
        eq(qrScans.convertedToTip, true)
      ))
    ]);

    const scans = scansResult[0]?.totalScans || 0;
    const uniqueSessions = scansResult[0]?.uniqueSessions || 0;
    const conversions = conversionsResult[0]?.conversions || 0;

    // Fix conversion rate calculation to be accurate
    const conversionRate = scans > 0 ? Number(((conversions / scans) * 100).toFixed(2)) : 0;

    return {
      scans,
      uniqueSessions,
      conversions,
      conversionRate: Math.min(conversionRate, 100)
    };
  }

  /**
   * Extract device breakdown from user agents
   */
  private extractDeviceBreakdown(scans: Array<{ deviceInfo: string }>) {
    const deviceMap = new Map<string, number>();
    
    scans.forEach(scan => {
      const device = scan.deviceInfo || 'Unknown';
      deviceMap.set(device, (deviceMap.get(device) || 0) + 1);
    });

    return Array.from(deviceMap.entries()).map(([device, count]) => ({
      device,
      count
    })).sort((a, b) => b.count - a.count);
  }

  /**
   * Parse user agent to extract device information
   */
  private parseDeviceInfo(userAgent: string): string {
    if (!userAgent) return 'Unknown';
    
    if (/iPhone|iPad|iPod/.test(userAgent)) return 'iOS';
    if (/Android/.test(userAgent)) return 'Android';
    if (/Windows/.test(userAgent)) return 'Windows';
    if (/Mac/.test(userAgent)) return 'Mac';
    if (/Linux/.test(userAgent)) return 'Linux';
    
    return 'Other';
  }

  /**
   * Invalidate analytics cache for a specific user
   */
  private invalidateUserCache(profileId: string): void {
    const cacheKey = `qr_analytics_${profileId}`;
    this.cache.delete(cacheKey);
  }

  /**
   * Clear all cache (for testing purposes)
   */
  clearAllCache(): void {
    this.cache.clear();
  }

  /**
   * Get QR scan statistics with user isolation
   */
  async getQRScanStats(profileId: string): Promise<{
    totalScans: number;
    uniqueVisitors: number;
    conversionRate: number;
  }> {
    return this.getBasicScanStats(profileId);
  }

  /**
   * Cleanup old cache entries to prevent memory leaks
   */
  cleanupCache(): void {
    const now = Date.now();
    const entriesToDelete: string[] = [];
    
    this.cache.forEach((value, key) => {
      if (now - value.timestamp > this.CACHE_TTL) {
        entriesToDelete.push(key);
      }
    });
    
    entriesToDelete.forEach(key => this.cache.delete(key));
  }
}

// Export singleton instance
export const qrAnalyticsService = new QRAnalyticsService();

// Cleanup cache every 10 minutes
setInterval(() => {
  qrAnalyticsService.cleanupCache();
}, 10 * 60 * 1000);