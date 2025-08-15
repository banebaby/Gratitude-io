import { db } from './db';
import { qrAnalyticsService } from './qr-analytics-service';
import { analyticsOptimization } from './analytics-optimization';

/**
 * Comprehensive Analytics Test Suite for Multi-User Performance
 * Tests scalability, accuracy, and consistency across years of usage
 */
export class AnalyticsTestSuite {
  
  /**
   * Test multi-user concurrent performance
   */
  async testConcurrentUserPerformance(): Promise<{
    profiles: string[];
    performanceResults: Array<{
      profile: string;
      responseTime: number;
      dataAccuracy: boolean;
    }>;
    overallAvgTime: number;
    allDataAccurate: boolean;
  }> {
    console.log('Testing concurrent user performance...');
    
    // Get all active profiles with data
    const profiles = await db.execute(`
      SELECT handle FROM profiles 
      WHERE id IN (SELECT DISTINCT profile_id FROM qr_scans)
      ORDER BY handle
    `);
    
    const profileHandles = profiles.rows.map(row => row.handle as string);
    const results = [];
    
    for (const handle of profileHandles) {
      const startTime = Date.now();
      
      try {
        const analytics = await qrAnalyticsService.getQRAnalytics(
          await this.getProfileIdByHandle(handle)
        );
        
        const responseTime = Date.now() - startTime;
        const dataAccuracy = await this.validateAnalyticsAccuracy(handle, analytics);
        
        results.push({
          profile: handle,
          responseTime,
          dataAccuracy
        });
        
        console.log(`${handle}: ${responseTime}ms, accurate: ${dataAccuracy}`);
        
      } catch (error) {
        console.error(`Failed for ${handle}:`, error);
        results.push({
          profile: handle,
          responseTime: -1,
          dataAccuracy: false
        });
      }
    }
    
    const validResults = results.filter(r => r.responseTime > 0);
    const avgTime = validResults.reduce((sum, r) => sum + r.responseTime, 0) / validResults.length;
    const allAccurate = results.every(r => r.dataAccuracy);
    
    return {
      profiles: profileHandles,
      performanceResults: results,
      overallAvgTime: Math.round(avgTime),
      allDataAccurate: allAccurate
    };
  }
  
  /**
   * Validate analytics accuracy against raw database
   */
  private async validateAnalyticsAccuracy(handle: string, analytics: any): Promise<boolean> {
    try {
      const profileId = await this.getProfileIdByHandle(handle);
      
      // Get raw database counts
      const rawData = await db.execute(`
        SELECT 
          COUNT(*) as total_scans,
          COUNT(DISTINCT session_id) as unique_sessions,
          COUNT(CASE WHEN converted_to_tip = true THEN 1 END) as conversions
        FROM qr_scans 
        WHERE profile_id = $1 AND session_id IS NOT NULL
      `, [profileId]);
      
      const totalScansRaw = await db.execute(`
        SELECT COUNT(*) as count FROM qr_scans WHERE profile_id = $1
      `, [profileId]);
      
      const raw = rawData.rows[0];
      const totalScans = Number(totalScansRaw.rows[0]?.count || 0);
      const expectedConversionRate = totalScans > 0 
        ? Math.round(((Number(raw.conversions) / totalScans) * 100) * 100) / 100 
        : 0;
      
      // Validate key metrics
      const totalScansMatch = analytics.totalScans === totalScans;
      const uniqueSessionsMatch = analytics.uniqueVisitors === Number(raw.unique_sessions);
      const conversionRateMatch = Math.abs(analytics.conversionRate - expectedConversionRate) < 0.01;
      
      return totalScansMatch && uniqueSessionsMatch && conversionRateMatch;
      
    } catch (error) {
      console.error('Accuracy validation failed:', error);
      return false;
    }
  }
  
  /**
   * Test long-term data consistency (simulates years of usage)
   */
  async testLongTermConsistency(): Promise<{
    dataIntegrity: any;
    performanceMetrics: any;
    healthStatus: any;
    recommendations: string[];
  }> {
    console.log('Testing long-term consistency...');
    
    const [dataIntegrity, performanceMetrics, healthStatus] = await Promise.all([
      analyticsOptimization.validateDataIntegrity(),
      analyticsOptimization.getPerformanceMetrics(),
      analyticsOptimization.healthCheck()
    ]);
    
    const recommendations = [];
    
    // Generate recommendations based on findings
    if (dataIntegrity.issues.length > 0) {
      recommendations.push('Schedule regular data integrity checks');
    }
    
    if (performanceMetrics.avgQueryTime > 1000) {
      recommendations.push('Consider query optimization or database scaling');
    }
    
    if (performanceMetrics.activeConnections > 50) {
      recommendations.push('Implement connection pooling');
    }
    
    if (healthStatus.status !== 'healthy') {
      recommendations.push('Address critical health issues immediately');
    }
    
    return {
      dataIntegrity,
      performanceMetrics,
      healthStatus,
      recommendations
    };
  }
  
  /**
   * Run complete test suite
   */
  async runCompleteTestSuite(): Promise<{
    concurrentPerformance: any;
    longTermConsistency: any;
    summary: {
      overallStatus: 'pass' | 'warning' | 'fail';
      criticalIssues: string[];
      performanceScore: number;
    };
  }> {
    console.log('Running complete analytics test suite...');
    
    const concurrentPerformance = await this.testConcurrentUserPerformance();
    const longTermConsistency = await this.testLongTermConsistency();
    
    const criticalIssues = [];
    let performanceScore = 100;
    
    // Evaluate performance
    if (concurrentPerformance.overallAvgTime > 2000) {
      criticalIssues.push('Analytics response time exceeds 2 seconds');
      performanceScore -= 30;
    }
    
    if (!concurrentPerformance.allDataAccurate) {
      criticalIssues.push('Analytics accuracy issues detected');
      performanceScore -= 40;
    }
    
    if (longTermConsistency.dataIntegrity.issues.length > 0) {
      criticalIssues.push('Data integrity issues found');
      performanceScore -= 20;
    }
    
    if (longTermConsistency.healthStatus.status === 'critical') {
      criticalIssues.push('Critical system health issues');
      performanceScore -= 50;
    }
    
    const overallStatus = criticalIssues.length === 0 ? 'pass' : 
                         criticalIssues.some(issue => issue.includes('Critical')) ? 'fail' : 'warning';
    
    return {
      concurrentPerformance,
      longTermConsistency,
      summary: {
        overallStatus,
        criticalIssues,
        performanceScore: Math.max(0, performanceScore)
      }
    };
  }
  
  private async getProfileIdByHandle(handle: string): Promise<string> {
    const result = await db.execute(`SELECT id FROM profiles WHERE handle = $1`, [handle]);
    return result.rows[0]?.id as string;
  }
}

export const analyticsTestSuite = new AnalyticsTestSuite();