// Analytics service for tip performance tracking
import { storage } from './storage';

export interface AnalyticsData {
  totalTips: number;
  totalAmount: number;
  averageTip: number;
  peakHours: { hour: number; tips: number; amount: number }[];
  dailyTrends: { date: string; tips: number; amount: number }[];
  conversionRate: number;
  qrScans: number;
  topHour: string | null; // Formatted peak hour like "8 PM" or null if no data
  earningsData: { date: string; amount: number; tips: number; avgTip: number }[];
}

export interface HeatmapData {
  hour: number;
  day: number; // 0 = Sunday, 6 = Saturday
  tips: number;
  amount: number;
}

export class AnalyticsService {
  
  async getTipAnalytics(profileId: string, days: number = 30): Promise<AnalyticsData> {
    try {
      const allTips = await storage.getTipsByProfile(profileId);
      const tips = allTips.filter(tip => tip.verificationStatus === 'verified' && tip.status === 'approved');
      const qrScans = await storage.getQrScansByProfile(profileId);
      
      const totalTips = tips.length;
      const totalAmount = tips.reduce((sum, tip) => sum + Number(tip.amount), 0);
      const averageTip = totalTips > 0 ? totalAmount / totalTips : 0;
      
      // Calculate conversion rate (verified+approved tips / unique QR scan sessions)
      // Count unique sessions instead of total scans to avoid inflated rates from multiple scans
      const uniqueSessions = new Set(qrScans.map(scan => scan.ipHash || scan.id)).size;
      // CRITICAL FIX: Cap conversion rate at 100% to prevent unrealistic values
      const conversionRate = uniqueSessions > 0 ? Math.min((totalTips / uniqueSessions) * 100, 100) : 0;
      
      // Group by hour for peak analysis
      const hourlyData = this.groupTipsByHour(tips);
      const peakHours = hourlyData
        .sort((a, b) => b.tips - a.tips)
        .slice(0, 5);
      
      // Format top peak hour for display
      const topHourData = peakHours.find(h => h.tips > 0);
      const topHour = topHourData ? this.formatHour(topHourData.hour) : 'No data';
      
      // Group by day for trends and create earnings data
      const dailyTrends = this.groupTipsByDay(tips, days);
      const earningsData = dailyTrends.map(day => ({
        date: day.date,
        amount: day.amount,
        tips: day.tips,
        avgTip: day.tips > 0 ? day.amount / day.tips : 0
      }));
      
      return {
        totalTips,
        totalAmount,
        averageTip,
        peakHours,
        dailyTrends,
        conversionRate,
        qrScans: qrScans.length,
        topHour,
        earningsData
      };
    } catch (error) {
      console.error('Analytics calculation error:', error);
      return this.getEmptyAnalytics();
    }
  }
  
  async getHeatmapData(profileId: string, days: number = 30): Promise<HeatmapData[]> {
    try {
      const tips = await storage.getTipsByProfile(profileId);
      const heatmapData: HeatmapData[] = [];
      
      // Initialize all hours and days with 0
      for (let day = 0; day < 7; day++) {
        for (let hour = 0; hour < 24; hour++) {
          heatmapData.push({ hour, day, tips: 0, amount: 0 });
        }
      }
      
      // Populate with actual tip data
      tips.forEach(tip => {
        const date = new Date(tip.createdAt || new Date());
        const hour = date.getHours();
        const day = date.getDay();
        
        const dataPoint = heatmapData.find(d => d.hour === hour && d.day === day);
        if (dataPoint) {
          dataPoint.tips += 1;
          dataPoint.amount += Number(tip.amount);
        }
      });
      
      return heatmapData;
    } catch (error) {
      console.error('Heatmap data error:', error);
      return this.getEmptyHeatmap();
    }
  }
  
  private groupTipsByHour(tips: any[]) {
    const hourlyData = Array.from({ length: 24 }, (_, hour) => ({
      hour,
      tips: 0,
      amount: 0
    }));
    
    tips.forEach(tip => {
      const hour = new Date(tip.createdAt).getHours();
      hourlyData[hour].tips += 1;
      hourlyData[hour].amount += Number(tip.amount);
    });
    
    return hourlyData;
  }
  
  private groupTipsByDay(tips: any[], days: number) {
    const dailyData = [];
    const now = new Date();
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayTips = tips.filter(tip => 
        tip.createdAt.startsWith(dateStr)
      );
      
      dailyData.push({
        date: dateStr,
        tips: dayTips.length,
        amount: dayTips.reduce((sum, tip) => sum + Number(tip.amount), 0)
      });
    }
    
    return dailyData;
  }
  
  private getEmptyAnalytics(): AnalyticsData {
    return {
      totalTips: 0,
      totalAmount: 0,
      averageTip: 0,
      peakHours: [],
      dailyTrends: [],
      conversionRate: 0,
      qrScans: 0,
      topHour: 'No data',
      earningsData: []
    };
  }

  private formatHour(hour: number): string {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    if (hour < 12) return `${hour} AM`;
    return `${hour - 12} PM`;
  }
  
  private getEmptyHeatmap(): HeatmapData[] {
    const heatmapData: HeatmapData[] = [];
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        heatmapData.push({ hour, day, tips: 0, amount: 0 });
      }
    }
    return heatmapData;
  }
  
  // Production-ready analytics calculation for scale deployment
  generateEmptyAnalytics(profileId: string): AnalyticsData {
    // Return empty state with proper structure for new profiles
    // This ensures consistent API response format for frontend
    return this.getEmptyAnalytics();
  }
}

export const analyticsService = new AnalyticsService();