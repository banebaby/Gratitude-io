import { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EarningsChart } from '@/components/analytics/EarningsChart';
import { TipHeatmap } from '@/components/analytics/TipHeatmap';
import { ImprovedTipHeatmap } from '@/components/analytics/ImprovedTipHeatmap';
import { MonthlyGoalWidget } from '@/components/analytics/MonthlyGoalWidget';
import { useEntitlements } from '@/hooks/useEntitlements';
import { useAuth } from '@/hooks/useAuth';
import { useOptimizedQuery, usePerformanceMetrics } from '@/hooks/useOptimizedQuery';

import { 
  DollarSign, 
  TrendingUp, 
  Target, 
  Calendar,
  BarChart3,
  Activity,
  Crown,
  Lock
} from 'lucide-react';

export default function Analytics() {
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d'>('30d');
  const { isPro } = useEntitlements();
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  // Performance monitoring
  const { getQueryStats } = usePerformanceMetrics();

  // Force refetch analytics data on mount and window focus
  useEffect(() => {
    // Invalidate analytics cache on component mount
    queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
    queryClient.invalidateQueries({ queryKey: ['/api/analytics/heatmap'] });
  }, []); // Run only once on mount

  // Optimized analytics query with advanced features
  const { 
    data: analyticsData, 
    isLoading: analyticsLoading, 
    error: analyticsError,
    prefetch: prefetchAnalytics,
    invalidate: invalidateAnalytics
  } = useOptimizedQuery({
    endpoint: '/api/analytics',
    queryKey: ['/api/analytics'],
    staleTime: 0, // Always get fresh data
    retry: 2,
    refetchOnWindowFocus: true // Refetch on focus
  });

  // Use earnings data from main analytics endpoint instead of separate call
  const earningsData = useMemo(() => {
    if (!analyticsData || typeof analyticsData !== 'object' || !('earningsData' in analyticsData) || !Array.isArray((analyticsData as any).earningsData)) return [];
    
    // Filter earnings data based on selected timeframe
    const now = new Date();
    const daysToShow = timeframe === '7d' ? 7 : timeframe === '30d' ? 30 : 90;
    const cutoffDate = new Date(now);
    cutoffDate.setDate(cutoffDate.getDate() - daysToShow);
    
    return ((analyticsData as any).earningsData as any[])
      .filter((item: any) => new Date(item.date) >= cutoffDate)
      .map((item: any) => ({
        date: item.date,
        amount: item.earnings || 0,
        tips: item.tips || 0,
        avgTip: item.avgTip || 0
      }));
  }, [analyticsData, timeframe]);
  
  const earningsLoading = analyticsLoading;

  // Optimized heatmap data with extended cache
  const { 
    data: heatmapData, 
    isLoading: heatmapLoading,
    prefetch: prefetchHeatmap
  } = useOptimizedQuery({
    endpoint: '/api/analytics/heatmap',
    queryKey: ['/api/analytics/heatmap'],
    enabled: !!analyticsData,
    staleTime: 0, // Always get fresh data
    retry: 1,
    refetchOnWindowFocus: true
  });

  // Memoized computed data for performance optimization with proper typing
  const data = useMemo(() => {
    const defaultData = {
      totalEarnings: 0,
      todayEarnings: 0,
      totalTips: 0,
      avgTip: 0,
      conversionRate: 0,
      topHour: '8 PM',
      topDay: 'Friday',
      weeklyGrowth: 0,
      qrScans: 0,
      pendingApprovals: 0,
      approvedCount: 0,
      recentActivity: [],
      earningsData: [],
      paymentMethods: { venmo: 0, cashapp: 0, zelle: 0 }
    };
    
    return analyticsData ? { ...defaultData, ...analyticsData } : defaultData;
  }, [analyticsData]);

  // Performance optimization - memoized calculations optimized for 1000+ users
  const performanceMetrics = useMemo(() => {
    const totalScans = data.qrScans || 0;
    const totalTips = data.totalTips || 0;
    // CRITICAL FIX: Cap conversion rate at 100% to prevent 10000% values
    const rawConversionRate = totalScans > 0 ? (totalTips / totalScans) * 100 : 0;
    const conversionRate = Math.min(rawConversionRate, 100).toFixed(1);
    const avgTipAmount = totalTips > 0 ? (data.totalEarnings / totalTips).toFixed(2) : '0.00';
    
    return {
      conversionRate: `${conversionRate}%`,
      avgTipAmount: `$${avgTipAmount}`,
      totalScans,
      totalTips
    };
  }, [data.qrScans, data.totalTips, data.totalEarnings]);

  // Enhanced Quick Insights calculations - optimized for high performance
  const quickInsights = useMemo(() => {
    const earningsArray = Array.isArray(earningsData) ? earningsData : 
                         Array.isArray(data.earningsData) ? data.earningsData : [];
    
    // Robust best day calculation
    const bestDay = (() => {
      if (!data?.topDay || data.topDay === 'N/A') {
        // Fallback calculation from earnings data if backend doesn't provide it
        const dayEarnings = new Map();
        earningsArray.forEach(item => {
          const dayName = new Date(item.date).toLocaleDateString('en-US', { weekday: 'long' });
          dayEarnings.set(dayName, (dayEarnings.get(dayName) || 0) + item.amount);
        });
        
        let maxEarnings = 0;
        let bestDayName = 'N/A';
        dayEarnings.forEach((earnings, dayName) => {
          if (earnings > maxEarnings) {
            maxEarnings = earnings;
            bestDayName = dayName;
          }
        });
        
        return bestDayName;
      }
      return data.topDay;
    })();

    // Accurate average per day calculation
    const avgPerDay = (() => {
      const daysWithEarnings = earningsArray.filter(item => item.amount > 0).length;
      const totalEarnings = data?.totalEarnings || 0;
      return daysWithEarnings > 0 ? totalEarnings / daysWithEarnings : 0;
    })();

    // Robust peak hour formatting with proper 12-hour conversion
    const peakHour = (() => {
      const topHour = data?.topHour;
      if (!topHour || topHour === 'N/A') return 'N/A';
      
      // If it's already in the correct format (contains AM/PM), return as is
      if (topHour.includes('AM') || topHour.includes('PM')) return topHour;
      
      // If it's military time format (like "23:00"), convert it
      if (topHour.includes(':')) {
        const [hourStr] = topHour.split(':');
        const hour = parseInt(hourStr, 10);
        if (!isNaN(hour) && hour >= 0 && hour <= 23) {
          if (hour === 0) return '12 AM';
          if (hour === 12) return '12 PM';
          if (hour < 12) return `${hour} AM`;
          return `${hour - 12} PM`;
        }
      }
      
      // Handle pure number format (like "23" instead of "23:00")
      const hourNum = parseInt(topHour, 10);
      if (!isNaN(hourNum) && hourNum >= 0 && hourNum <= 23) {
        if (hourNum === 0) return '12 AM';
        if (hourNum === 12) return '12 PM';
        if (hourNum < 12) return `${hourNum} AM`;
        return `${hourNum - 12} PM`;
      }
      
      return topHour;
    })();

    return {
      bestDay,
      avgPerDay,
      peakHour
    };
  }, [earningsData, data?.earningsData, data?.totalEarnings, data?.topDay, data?.topHour]);

  // Performance optimization with background prefetching
  useEffect(() => {
    if (analyticsData) {
      // Prefetch related data in background
      const timer = setTimeout(() => {
        prefetchHeatmap();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [analyticsData, prefetchHeatmap]);

  // Optimized refresh with performance tracking
  const handleRefresh = useCallback(() => {
    const stats = getQueryStats();
    console.log('Query cache stats:', stats);
    
    invalidateAnalytics();
    // Stagger invalidations to prevent overwhelming the server
    setTimeout(() => {
      if (heatmapData) prefetchHeatmap();
    }, 500);
  }, [invalidateAnalytics, prefetchHeatmap, heatmapData, getQueryStats]);

  // Smart timeframe change - earnings data now comes from main analytics
  const handleTimeframeChange = useCallback((newTimeframe: '7d' | '30d' | '90d') => {
    setTimeframe(newTimeframe);
    // No need to invalidate separate earnings cache since data comes from main analytics
  }, []);

  // Loading states optimization
  const isAnyLoading = analyticsLoading || earningsLoading || heatmapLoading;

  // Show simple message if there's an error accessing analytics
  if (analyticsError) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
        <div className="relative min-h-screen p-3 md:p-4">
          <div className="max-w-6xl mx-auto pt-6 md:pt-8 space-y-6 md:space-y-8">
            <div className="text-center py-12">
              <h2 className="text-2xl font-bold text-white mb-4">
                Analytics Dashboard
              </h2>
              <p className="text-slate-300">
                Loading your analytics data...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (analyticsLoading) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
        <div className="relative min-h-screen p-3 md:p-4">
          <div className="max-w-6xl mx-auto pt-6 md:pt-8 space-y-6 md:space-y-8">
            <div className="text-center py-12">
              <h2 className="text-2xl font-bold text-white mb-4">
                Analytics Dashboard
              </h2>
              <p className="text-slate-300">
                Loading your analytics...
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Early return if user not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
        <div className="relative min-h-screen p-3 md:p-4">
          <div className="max-w-6xl mx-auto pt-6 md:pt-8 space-y-6 md:space-y-8">
            <div className="text-center py-12">
              <h2 className="text-2xl font-bold text-white mb-4">Analytics Dashboard</h2>
              <p className="text-slate-300">Please log in to view your analytics.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background matching website theme */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900/20" />
      
      <div className="relative min-h-screen p-3 md:p-4">
        <div className="max-w-6xl mx-auto pt-6 md:pt-8 space-y-6 md:space-y-8">
          {/* Header with website theme */}
          <div className="text-center space-y-6 relative">
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/10 via-teal-400/10 to-cyan-400/10 blur-3xl -z-10" />
            
            <div className="relative">
              <div className="inline-flex items-center gap-4 mb-6">
                <div className="relative">
                  <div className="w-20 h-20 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center shadow-2xl shadow-emerald-500/25">
                    <TrendingUp className="w-10 h-10 text-white" />
                  </div>
                  <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-r from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                    <Crown className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="text-left">
                  <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white via-emerald-100 to-teal-100 bg-clip-text text-transparent">
                    Analytics Dashboard
                  </h1>
                  <p className="text-emerald-300 font-medium text-lg mt-1">
                    Your performance insights center
                  </p>
                </div>
              </div>
            </div>
            
            <p className="text-slate-300 max-w-3xl mx-auto leading-relaxed text-lg">
              Track earnings, analyze tip patterns, and optimize your performance with real-time analytics and insights.
            </p>
          </div>
          
          <div className="flex items-center justify-between">
            <div></div>
          
            <div className="flex items-center gap-3">
              {!isPro && (
                <Badge variant="outline" className="gap-1">
                  <Lock className="w-3 h-3" />
                  Limited Access
                </Badge>
              )}
            </div>
          </div>

          {/* Key Metrics - Enhanced Mobile/Desktop Responsiveness */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {/* Total Earnings */}
            <div className="glass-smooth p-3 md:p-4 lg:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300" data-testid="card-total-earnings">
              <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br from-emerald-500/20 to-transparent rounded-full -translate-y-6 translate-x-6 md:-translate-y-8 md:translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-2 md:mb-3">
                  <DollarSign className="w-6 h-6 md:w-8 md:h-8 text-emerald-400 flex-shrink-0" />
                  <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-xs">
                    Total
                  </Badge>
                </div>
                <div className="space-y-1 md:space-y-2">
                  <p className="text-xl md:text-2xl lg:text-3xl font-bold text-white break-words">
                    ${data.totalEarnings.toFixed(2)}
                  </p>
                  <p className="text-xs md:text-sm text-slate-400">From {data.totalTips} tips</p>
                </div>
              </div>
            </div>

            {/* Average Tip */}
            <div className="glass-smooth p-3 md:p-4 lg:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300" data-testid="card-average-tip">
              <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br from-teal-500/20 to-transparent rounded-full -translate-y-6 translate-x-6 md:-translate-y-8 md:translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-2 md:mb-3">
                  <Target className="w-6 h-6 md:w-8 md:h-8 text-teal-400 flex-shrink-0" />
                  <Badge className="bg-teal-500/20 text-teal-300 border-teal-500/30 text-xs">
                    Avg
                  </Badge>
                </div>
                <div className="space-y-1 md:space-y-2">
                  <p className="text-xl md:text-2xl lg:text-3xl font-bold text-white break-words">
                    ${data.avgTip.toFixed(2)}
                  </p>
                  <p className="text-xs md:text-sm text-slate-400">Per tip</p>
                </div>
              </div>
            </div>

            {/* QR Scans - Pro gate */}
            <div className="glass-smooth p-3 md:p-4 lg:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300" data-testid="card-qr-scans">
              <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br from-blue-500/20 to-transparent rounded-full -translate-y-6 translate-x-6 md:-translate-y-8 md:translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-2 md:mb-3">
                  <TrendingUp className="w-6 h-6 md:w-8 md:h-8 text-blue-400 flex-shrink-0" />
                  <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30 text-xs">
                    Scans
                  </Badge>
                </div>
                <div className="space-y-1 md:space-y-2">
                  {isPro ? (
                    <p className="text-xl md:text-2xl lg:text-3xl font-bold text-white break-words">
                      {data.qrScans.toLocaleString()}
                    </p>
                  ) : (
                    <p className="text-xl md:text-2xl lg:text-3xl font-bold text-white/40 break-words">
                      •••
                    </p>
                  )}
                  <p className="text-xs md:text-sm text-slate-400">Total scans</p>
                </div>
              </div>
            </div>

            {/* Peak Hour - Pro gate */}
            <div className="glass-smooth p-3 md:p-4 lg:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300" data-testid="card-peak-hour">
              <div className="absolute top-0 right-0 w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br from-purple-500/20 to-transparent rounded-full -translate-y-6 translate-x-6 md:-translate-y-8 md:translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-2 md:mb-3">
                  <Activity className="w-6 h-6 md:w-8 md:h-8 text-purple-400 flex-shrink-0" />
                  <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30 text-xs">
                    Peak
                  </Badge>
                </div>
                <div className="space-y-1 md:space-y-2">
                  {isPro ? (
                    <p className="text-xl md:text-2xl lg:text-3xl font-bold text-white break-words" data-testid="text-peak-hour">
                      {data.topHour || 'N/A'}
                    </p>
                  ) : (
                    <p className="text-xl md:text-2xl lg:text-3xl font-bold text-white/40 break-words">
                      •••
                    </p>
                  )}
                  <p className="text-xs md:text-sm text-slate-400">Peak activity</p>
                </div>
              </div>
            </div>
          </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Charts */}
          <div className="lg:col-span-2 space-y-6 lg:space-y-8">
            {/* Time Period Selector - Above Earnings Chart */}
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-white">Earnings Overtime</h3>
              <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                {(['7d', '30d', '90d'] as const).map((period) => (
                  <Button
                    key={period}
                    variant={timeframe === period ? "default" : "ghost"}
                    size="sm"
                    onClick={() => handleTimeframeChange(period)}
                    className="text-xs"
                  >
                    {period === '7d' ? '7 Days' : period === '30d' ? '30 Days' : '90 Days'}
                  </Button>
                ))}
              </div>
            </div>

            {/* Earnings Chart */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <EarningsChart 
                data={Array.isArray(earningsData) ? earningsData : (Array.isArray(data.earningsData) ? data.earningsData : [])} 
                timeframe={timeframe}
              />
            </motion.div>

            {/* Tip Heatmap - Pro Feature */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              {isPro ? (
                <ImprovedTipHeatmap data={Array.isArray(heatmapData) ? heatmapData : []} />
              ) : (
                <Card className="p-8 text-center relative overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-blue-500/10" />
                  <div className="relative space-y-4">
                    <Crown className="w-12 h-12 text-purple-500 mx-auto" />
                    <h3 className="text-xl font-semibold">Tip Heatmap</h3>
                    <p className="text-gray-600 dark:text-gray-400">
                      See when your customers tip most. Upgrade to Pro to unlock detailed heatmaps.
                    </p>
                    <Button 
                      className="mt-4"
                      onClick={() => setLocation('/subscribe')}
                    >
                      Upgrade to Pro
                    </Button>
                  </div>
                </Card>
              )}
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4 lg:space-y-6">
            {/* Monthly Goal Widget - Only show once */}
            {isPro ? (
              <MonthlyGoalWidget 
                totalEarnings={data?.totalEarnings || 0}
                className="w-full"
              />
            ) : (
              <Card className="p-6 text-center">
                <Crown className="w-8 h-8 text-purple-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Monthly Goals</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                  Set and track monthly earnings goals.
                </p>
                <Button 
                  size="sm"
                  onClick={() => setLocation('/subscribe')}
                >
                  Upgrade to Pro
                </Button>
              </Card>
            )}

            {/* Peak Performance - Pro gate */}
            {isPro ? (
              <Card className="p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Peak Performance
                </h3>
                <div className="space-y-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 dark:text-gray-400">Peak performance evening</span>
                    <span className="font-medium" data-testid="text-peak-hour">
                      {quickInsights.peakHour}
                    </span>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="p-6 text-center">
                <Crown className="w-8 h-8 text-purple-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Peak Performance</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                  See your best performing hours and optimize timing.
                </p>
                <Button 
                  size="sm"
                  onClick={() => setLocation('/subscribe')}
                >
                  Upgrade to Pro
                </Button>
              </Card>
            )}

            {/* Export Analytics - Pro tier gate */}
            {isPro ? (
              <Card className="p-6">
                <h3 className="font-semibold mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Export Data
                </h3>
                <div className="space-y-3">
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => console.log('Export analytics')}
                  >
                    Export Analytics
                  </Button>
                </div>
              </Card>
            ) : (
              <Card className="p-6 text-center">
                <Crown className="w-8 h-8 text-purple-500 mx-auto mb-3" />
                <h3 className="font-semibold mb-2">Export Data</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
                  Export your analytics data to CSV or PDF.
                </p>
                <Button 
                  size="sm"
                  onClick={() => setLocation('/subscribe')}
                >
                  Upgrade to Pro
                </Button>
              </Card>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}