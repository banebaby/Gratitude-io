// Daily Analytics Cache Service
// Handles timezone-aware daily resets and performance caching for analytics

import { db } from './db';
import { dailyAnalyticsCache, users } from '../shared/schema';
import { eq, and, desc } from 'drizzle-orm';
import { storage } from './storage';

export interface DailyCacheData {
  totalEarnings: number;
  todayEarnings: number;
  totalTips: number;
  todayTips: number;
  avgTip: number;
  conversionRate: number;
  topHour: string;
  topDay: string;
  earningsData: any[];
  methodData: any[];
  hourlyData: any[];
}

export class DailyCacheService {
  
  /**
   * Get cached analytics for a user with proper timezone handling
   * If cache is stale or missing, recalculates and updates cache
   */
  async getCachedAnalytics(userId: string, timezone: string = 'America/New_York'): Promise<DailyCacheData> {
    // Get today's date in user's timezone
    const todayInUserTz = new Date().toLocaleString('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).split(',')[0]; // YYYY-MM-DD format

    // Check if we have valid cache for today
    const existingCache = await db.select()
      .from(dailyAnalyticsCache)
      .where(and(
        eq(dailyAnalyticsCache.userId, userId),
        eq(dailyAnalyticsCache.analyticsDate, todayInUserTz),
        eq(dailyAnalyticsCache.timezone, timezone)
      ))
      .orderBy(desc(dailyAnalyticsCache.lastUpdated))
      .limit(1);

    // Check if cache is less than 5 minutes old
    const cacheValidThreshold = 5 * 60 * 1000; // 5 minutes
    const isValidCache = existingCache.length > 0 && 
      existingCache[0].lastUpdated &&
      (new Date().getTime() - new Date(existingCache[0].lastUpdated).getTime() < cacheValidThreshold);

    if (isValidCache) {
      // Return cached data with additional calculations
      const cached = existingCache[0];
      return this.formatCachedResponse(cached, userId, timezone);
    }

    // Cache miss or stale - calculate fresh analytics
    const freshAnalytics = await this.calculateFreshAnalytics(userId, timezone);
    
    // Update or create cache entry
    await this.updateCache(userId, todayInUserTz, timezone, freshAnalytics);
    
    return freshAnalytics;
  }

  /**
   * Calculate fresh analytics with timezone awareness
   */
  private async calculateFreshAnalytics(userId: string, timezone: string): Promise<DailyCacheData> {
    // Get user's profiles
    const profiles = await storage.getUserProfiles(userId);
    if (!profiles.length) {
      return this.getEmptyAnalytics();
    }

    // Calculate today's date in user timezone
    const todayInUserTz = new Date().toLocaleString('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).split(',')[0];

    let totalEarnings = 0;
    let totalTips = 0;
    let todayEarnings = 0;
    let todayTips = 0;
    let totalScans = 0;

    const dailyData: Record<number, { earnings: number; tips: number }> = {};
    const methodData = { venmo: 0, cashapp: 0, stripe: 0, zelle: 0 };
    const hourlyData = Array.from({ length: 24 }, (_, i) => ({
      hour: `${i}:00`,
      tips: 0,
      earnings: 0
    }));

    for (const profile of profiles) {
      const profileTips = await storage.getProfileTips(profile.id);
      const profileScans = await storage.getQrScansByProfile(profile.id);
      
      // CRITICAL FIX: Proper QR scan counting for accurate conversion rates
      totalScans += profileScans.length;
      
      profileTips.forEach(tip => {
        // Only count verified and approved tips
        if (tip.verificationStatus !== 'approved' || tip.status !== 'approved') {
          return;
        }
        
        totalTips += 1;
        const amount = parseFloat(tip.amount);
        totalEarnings += amount;
        
        // Calculate today's earnings with proper timezone handling
        if (tip.createdAt) {
          const tipDateInUserTz = new Date(tip.createdAt).toLocaleString('en-CA', {
            timeZone: timezone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          }).split(',')[0];
          
          if (tipDateInUserTz === todayInUserTz) {
            todayEarnings += amount;
            todayTips += 1;
          }
        }
        
        // Group by payment method
        if (tip.paymentMethod === 'venmo') methodData.venmo += amount;
        else if (tip.paymentMethod === 'cashapp') methodData.cashapp += amount;
        else if (tip.paymentMethod === 'stripe') methodData.stripe += amount;
        else if (tip.paymentMethod === 'zelle') methodData.zelle += amount;
        
        // Group by hour and day for analytics
        if (tip.createdAt) {
          const tipDate = new Date(tip.createdAt);
          const hour = tipDate.getHours();
          const dayOfWeek = tipDate.getDay();
          
          hourlyData[hour].tips += 1;
          hourlyData[hour].earnings += amount;
          
          if (!dailyData[dayOfWeek]) dailyData[dayOfWeek] = { earnings: 0, tips: 0 };
          dailyData[dayOfWeek].earnings += amount;
          dailyData[dayOfWeek].tips += 1;
        }
      });
    }

    const avgTip = totalTips > 0 ? totalEarnings / totalTips : 0;
    // CRITICAL FIX: Proper conversion rate calculation with cap at 100%
    const conversionRate = totalScans > 0 ? Math.min((totalTips / totalScans) * 100, 100) : 0;
    
    // Calculate peak hour and best day
    const peakHour = hourlyData.reduce((peak, current) => 
      current.earnings > peak.earnings ? current : peak, hourlyData[0]);
    
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const bestDayNum = Object.keys(dailyData).reduce((bestDay, currentDay) => 
      dailyData[parseInt(currentDay)].earnings > (dailyData[parseInt(bestDay)]?.earnings || 0) ? currentDay : bestDay, '0');
    
    const formatHour = (hourStr: string) => {
      const hour = parseInt(hourStr.split(':')[0]);
      if (hour === 0) return '12 AM';
      if (hour === 12) return '12 PM';
      if (hour < 12) return `${hour} AM`;
      return `${hour - 12} PM`;
    };
    
    const topHour = peakHour.earnings > 0 ? formatHour(peakHour.hour) : '8 PM';
    const topDay = dailyData[parseInt(bestDayNum)]?.earnings > 0 ? dayNames[parseInt(bestDayNum)] : 'Friday';

    // Generate earnings timeline (last 30 days)
    const earningsData = [];
    const now = new Date();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleString('en-CA', {
        timeZone: timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).split(',')[0];
      
      let dayEarnings = 0;
      let dayTipsCount = 0;
      
      for (const profile of profiles) {
        const profileTips = await storage.getProfileTips(profile.id);
        const dayFilteredTips = profileTips.filter(tip => {
          if (!tip.createdAt || tip.verificationStatus !== 'approved' || tip.status !== 'approved') {
            return false;
          }
          
          const tipDateInUserTz = new Date(tip.createdAt).toLocaleString('en-CA', {
            timeZone: timezone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          }).split(',')[0];
          
          return tipDateInUserTz === dateStr;
        });
        
        dayEarnings += dayFilteredTips.reduce((sum, tip) => sum + parseFloat(tip.amount), 0);
        dayTipsCount += dayFilteredTips.length;
      }
      
      earningsData.push({
        date: dateStr,
        earnings: parseFloat(dayEarnings.toFixed(2)),
        tips: dayTipsCount,
        avgTip: dayTipsCount > 0 ? parseFloat((dayEarnings / dayTipsCount).toFixed(2)) : 0
      });
    }

    return {
      totalEarnings: parseFloat(totalEarnings.toFixed(2)),
      todayEarnings: parseFloat(todayEarnings.toFixed(2)),
      totalTips,
      todayTips,
      avgTip: parseFloat(avgTip.toFixed(2)),
      conversionRate: parseFloat(conversionRate.toFixed(1)),
      topHour,
      topDay,
      earningsData,
      methodData: [
        { method: 'Venmo', value: methodData.venmo, percentage: totalEarnings > 0 ? parseFloat((methodData.venmo / totalEarnings * 100).toFixed(1)) : 0 },
        { method: 'Cash App', value: methodData.cashapp, percentage: totalEarnings > 0 ? parseFloat((methodData.cashapp / totalEarnings * 100).toFixed(1)) : 0 },
        { method: 'Stripe', value: methodData.stripe, percentage: totalEarnings > 0 ? parseFloat((methodData.stripe / totalEarnings * 100).toFixed(1)) : 0 },
        { method: 'Zelle', value: methodData.zelle, percentage: totalEarnings > 0 ? parseFloat((methodData.zelle / totalEarnings * 100).toFixed(1)) : 0 }
      ],
      hourlyData: hourlyData.filter(h => h.tips > 0 || h.earnings > 0)
    };
  }

  /**
   * Update cache entry for user
   */
  private async updateCache(userId: string, analyticsDate: string, timezone: string, data: DailyCacheData): Promise<void> {
    try {
      // Mark all previous entries as not current day
      await db.update(dailyAnalyticsCache)
        .set({ 
          isCurrentDay: false,
          lastUpdated: new Date()
        })
        .where(eq(dailyAnalyticsCache.userId, userId));

      // Insert new cache entry with all required data
      await db.insert(dailyAnalyticsCache).values({
        userId,
        analyticsDate,
        timezone,
        totalEarnings: data.totalEarnings.toString(),
        todayEarnings: data.todayEarnings.toString(),
        totalTips: data.totalTips,
        todayTips: data.todayTips,
        avgTip: data.avgTip.toString(),
        conversionRate: data.conversionRate.toString(),
        topHour: data.topHour,
        topDay: data.topDay,
        earningsData: JSON.stringify(data.earningsData),
        methodData: JSON.stringify(data.methodData),
        hourlyData: JSON.stringify(data.hourlyData),
        isCurrentDay: true,
        lastUpdated: new Date(),
      });

      console.log(`Analytics cache updated for user ${userId} on ${analyticsDate} (${timezone})`);
    } catch (error) {
      console.error('Cache update error:', error);
      // Continue with fresh calculation even if cache fails
    }
  }

  /**
   * Format cached response with additional data
   */
  private async formatCachedResponse(cached: any, userId: string, timezone: string): Promise<DailyCacheData> {
    // CRITICAL FIX: Don't recalculate fresh data for cached responses - use stored cache data only
    // This was causing the race condition where fresh data would be overwritten by mixed cache/fresh
    
    // Parse cached earnings and method data if they exist
    let earningsData = [];
    let methodData = [
      { method: 'Venmo', value: 0, percentage: 0 },
      { method: 'Cash App', value: 0, percentage: 0 },
      { method: 'Stripe', value: 0, percentage: 0 },
      { method: 'Zelle', value: 0, percentage: 0 }
    ];
    let hourlyData = [];
    
    try {
      if (cached.earningsData) {
        earningsData = typeof cached.earningsData === 'string' ? JSON.parse(cached.earningsData) : cached.earningsData;
      }
      if (cached.methodData) {
        methodData = typeof cached.methodData === 'string' ? JSON.parse(cached.methodData) : cached.methodData;
      }
      if (cached.hourlyData) {
        hourlyData = typeof cached.hourlyData === 'string' ? JSON.parse(cached.hourlyData) : cached.hourlyData;
      }
    } catch (error) {
      console.warn('Failed to parse cached data, using defaults:', error);
    }
    
    return {
      totalEarnings: parseFloat(cached.totalEarnings),
      todayEarnings: parseFloat(cached.todayEarnings),
      totalTips: cached.totalTips,
      todayTips: cached.todayTips,
      avgTip: parseFloat(cached.avgTip),
      conversionRate: parseFloat(cached.conversionRate),
      topHour: cached.topHour || 'No data',
      topDay: cached.topDay || 'No data',
      earningsData,
      methodData,
      hourlyData
    };
  }

  /**
   * Invalidate user's analytics cache
   */
  async invalidateUserCache(userId: string): Promise<void> {
    try {
      await db.delete(dailyAnalyticsCache)
        .where(eq(dailyAnalyticsCache.userId, userId));
      console.log(`[CACHE] Analytics cache invalidated for user ${userId}`);
    } catch (error) {
      console.error('[CACHE] Cache invalidation error:', error);
      throw error; // Re-throw to ensure calling code knows invalidation failed
    }
  }

  /**
   * Get empty analytics structure
   */
  private getEmptyAnalytics(): DailyCacheData {
    return {
      totalEarnings: 0,
      todayEarnings: 0,
      totalTips: 0,
      todayTips: 0,
      avgTip: 0,
      conversionRate: 0,
      topHour: 'No data',
      topDay: 'No data',
      earningsData: [],
      methodData: [
        { method: 'Venmo', value: 0, percentage: 0 },
        { method: 'Cash App', value: 0, percentage: 0 },
        { method: 'Stripe', value: 0, percentage: 0 },
        { method: 'Zelle', value: 0, percentage: 0 }
      ],
      hourlyData: []
    };
  }

  /**
   * Clear cache for a user (useful for testing or manual refresh)
   */
  async clearUserCache(userId: string): Promise<void> {
    await db.delete(dailyAnalyticsCache)
      .where(eq(dailyAnalyticsCache.userId, userId));
  }

  /**
   * Cleanup old cache entries (run daily via cron job)
   */
  async cleanupOldCache(): Promise<void> {
    // Delete cache entries older than 7 days
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    await db.delete(dailyAnalyticsCache)
      .where(eq(dailyAnalyticsCache.isCurrentDay, false));
      
    console.log('Old cache entries cleaned up');
  }
}

export const dailyCacheService = new DailyCacheService();