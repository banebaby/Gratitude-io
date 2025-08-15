import { eq, and, sql } from 'drizzle-orm';
import { db } from './db';
import { qrScans, tips } from '@shared/schema';

/**
 * QR Conversion Tracker - Ensures accurate conversion tracking between QR scans and tips
 * 
 * This service provides:
 * - Session-based conversion tracking
 * - Automatic scan-to-tip linking
 * - User-isolated conversion metrics
 * - Real-time conversion rate updates
 */
export class QRConversionTracker {
  
  /**
   * Mark QR scan as converted when a tip is created
   * Critical for accurate conversion rate calculations
   */
  async markConversion(profileId: string, sessionId: string, tipId: string): Promise<void> {
    try {
      // Find the most recent QR scan for this session
      const recentScan = await db.select()
        .from(qrScans)
        .where(and(
          eq(qrScans.profileId, profileId),
          eq(qrScans.sessionId, sessionId)
        ))
        .orderBy(qrScans.createdAt)
        .limit(1);

      if (recentScan.length > 0) {
        // Mark scan as converted
        await db.update(qrScans)
          .set({
            convertedToTip: true,
            tipId: tipId
          })
          .where(eq(qrScans.id, recentScan[0].id));
      }
    } catch (error) {
      console.error('Failed to mark QR conversion:', error);
      // Don't throw - conversion tracking failure shouldn't break tip creation
    }
  }

  /**
   * Track when a tip payment is completed to update conversion status
   */
  async updateConversionStatus(tipId: string, isCompleted: boolean): Promise<void> {
    try {
      // Find QR scan linked to this tip
      const linkedScan = await db.select()
        .from(qrScans)
        .where(eq(qrScans.tipId, tipId))
        .limit(1);

      if (linkedScan.length > 0) {
        // Update conversion status based on payment completion
        await db.update(qrScans)
          .set({
            convertedToTip: isCompleted
          })
          .where(eq(qrScans.id, linkedScan[0].id));
      }
    } catch (error) {
      console.error('Failed to update conversion status:', error);
    }
  }

  /**
   * Get conversion funnel for analytics
   */
  async getConversionFunnel(profileId: string, timeRange?: { start: Date; end: Date }) {
    try {
      // Build proper queries with conditional time filtering
      let scansConditions = [eq(qrScans.profileId, profileId)];
      let tipsConditions = [eq(tips.profileId, profileId)];

      if (timeRange) {
        scansConditions.push(
          sql`${qrScans.createdAt} >= ${timeRange.start}`,
          sql`${qrScans.createdAt} <= ${timeRange.end}`
        );
        tipsConditions.push(
          sql`${tips.createdAt} >= ${timeRange.start}`,
          sql`${tips.createdAt} <= ${timeRange.end}`
        );
      }

      const scansQuery = db.select().from(qrScans).where(and(...scansConditions));
      const tipsQuery = db.select().from(tips).where(and(...tipsConditions));

      const [scans, tipResults] = await Promise.all([
        scansQuery,
        tipsQuery
      ]);

      const uniqueSessions = new Set(scans.map(scan => scan.sessionId)).size;
      const conversions = scans.filter(scan => scan.convertedToTip).length;
      const verifiedTips = tipResults.filter(tip => 
        tip.verificationStatus === 'verified' && tip.status === 'approved'
      ).length;

      return {
        totalScans: scans.length,
        uniqueSessions,
        conversions,
        verifiedTips,
        conversionRate: scans.length > 0 ? (conversions / scans.length) * 100 : 0,
        sessionConversionRate: uniqueSessions > 0 ? (conversions / uniqueSessions) * 100 : 0
      };
    } catch (error) {
      console.error('Failed to get conversion funnel:', error);
      return {
        totalScans: 0,
        uniqueSessions: 0,
        conversions: 0,
        verifiedTips: 0,
        conversionRate: 0,
        sessionConversionRate: 0
      };
    }
  }
}

export const qrConversionTracker = new QRConversionTracker();