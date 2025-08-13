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
    staleTime: 30000,
    retry: 2,
    refetchOnWindowFocus: false
  });

  // Optimized earnings data with advanced caching
  const { 
    data: earningsData, 
    isLoading: earningsLoading,
    prefetch: prefetchEarnings
  } = useOptimizedQuery({
    endpoint: `/api/analytics/earnings?timeframe=${timeframe}`,
    queryKey: ['/api/analytics/earnings', timeframe],
    enabled: !!analyticsData,
    staleTime: 60000,
    retry: 1
  });

  // Optimized heatmap data with extended cache
  const { 
    data: heatmapData, 
    isLoading: heatmapLoading,
    prefetch: prefetchHeatmap
  } = useOptimizedQuery({
    endpoint: '/api/analytics/heatmap',
    queryKey: ['/api/analytics/heatmap'],
    enabled: !!analyticsData,
    staleTime: 120000,
    retry: 1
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
      approvedTips: 0,
      deniedTips: 0,
      tipApprovalRate: 0,
      scanToTipRate: 0,
      recentActivity: [],
      earningsData: [],
      paymentMethods: { venmo: 0, cashapp: 0, zelle: 0 }
    };
    
    return analyticsData ? { ...defaultData, ...analyticsData } : defaultData;
  }, [analyticsData]);

  // Performance optimization - memoized calculations with best conversion metric
  const performanceMetrics = useMemo(() => {
    const totalScans = data.qrScans || 0;
    const approvedTips = data.approvedTips || data.totalTips || 0;
    const deniedTips = data.deniedTips || 0;
    
    // Primary metric: QR Scan to Completed Tip Rate (most business-critical)
    const scanToTipRate = totalScans > 0 ? ((approvedTips / totalScans) * 100) : 0;
    
    // Secondary metric: Tip Approval Rate (for tip quality insights)
    const tipApprovalRate = (approvedTips + deniedTips) > 0 ? ((approvedTips / (approvedTips + deniedTips)) * 100) : 100;
    
    const avgTipAmount = approvedTips > 0 ? (data.totalEarnings / approvedTips) : 0;
    
    return {
      conversionRate: `${scanToTipRate.toFixed(1)}%`,
      tipApprovalRate: `${tipApprovalRate.toFixed(1)}%`,
      avgTipAmount: `$${avgTipAmount.toFixed(2)}`,
      totalScans,
      approvedTips,
      deniedTips
    };
  }, [data.qrScans, data.totalTips, data.totalEarnings, data.approvedTips, data.deniedTips]);

  // Performance optimization with background prefetching
  useEffect(() => {
    if (analyticsData) {
      // Prefetch related data in background
      const timer = setTimeout(() => {
        prefetchHeatmap();
        if (timeframe !== '30d') {
          // Prefetch other timeframes
          prefetchEarnings();
        }
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [analyticsData, prefetchHeatmap, prefetchEarnings, timeframe]);

  // Optimized refresh with performance tracking
  const handleRefresh = useCallback(() => {
    const stats = getQueryStats();
    console.log('Query cache stats:', stats);
    
    invalidateAnalytics();
    // Stagger invalidations to prevent overwhelming the server
    setTimeout(() => {
      if (heatmapData) prefetchHeatmap();
    }, 500);
    setTimeout(() => {
      if (earningsData) prefetchEarnings();
    }, 1000);
  }, [invalidateAnalytics, prefetchHeatmap, prefetchEarnings, heatmapData, earningsData, getQueryStats]);

  // Smart timeframe change with predictive loading
  const handleTimeframeChange = useCallback((newTimeframe: '7d' | '30d' | '90d') => {
    setTimeframe(newTimeframe);
    // Immediately prefetch new timeframe data
    setTimeout(() => prefetchEarnings(), 100);
  }, [prefetchEarnings]);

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
              <div className="flex bg-gray-100 dark:bg-gray-800 rounded-lg p-1">
                {(['7d', '30d', '90d'] as const).map((period) => (
                  <Button
                    key={period}
                    variant={timeframe === period ? "default" : "ghost"}
                    size="sm"
                    onClick={() => setTimeframe(period)}
                    className="text-xs"
                  >
                    {period === '7d' ? '7 Days' : period === '30d' ? '30 Days' : '90 Days'}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
            {/* Total Earnings */}
            <div className="glass-smooth p-4 md:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-emerald-500/20 to-transparent rounded-full -translate-y-8 translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <DollarSign className="w-8 h-8 text-emerald-400" />
                  <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                    Total
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-white">
                    ${data.totalEarnings.toFixed(2)}
                  </p>
                  <p className="text-sm text-slate-400">From {data.totalTips} tips</p>
                </div>
              </div>
            </div>

            {/* Average Tip */}
            <div className="glass-smooth p-4 md:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-teal-500/20 to-transparent rounded-full -translate-y-8 translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <Target className="w-8 h-8 text-teal-400" />
                  <Badge className="bg-teal-500/20 text-teal-300 border-teal-500/30">
                    Average
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-white">
                    ${data.avgTip.toFixed(2)}
                  </p>
                  <p className="text-sm text-slate-400">Per transaction</p>
                </div>
              </div>
            </div>

            {/* QR Scans */}
            <div className="glass-smooth p-4 md:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-blue-500/20 to-transparent rounded-full -translate-y-8 translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <TrendingUp className="w-8 h-8 text-blue-400" />
                  <Badge className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                    Scans
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-white">
                    {data.qrScans}
                  </p>
                  <p className="text-sm text-slate-400">Total scans</p>
                </div>
              </div>
            </div>

            {/* Peak Hour */}
            <div className="glass-smooth p-4 md:p-5 relative overflow-hidden group hover:scale-105 transition-transform duration-300">
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-purple-500/20 to-transparent rounded-full -translate-y-8 translate-x-8" />
              <div className="relative">
                <div className="flex items-center justify-between mb-3">
                  <Activity className="w-8 h-8 text-purple-400" />
                  <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/30">
                    Peak
                  </Badge>
                </div>
                <div className="space-y-2">
                  <p className="text-3xl font-bold text-white">
                    {data.topHour || '8 PM'}
                  </p>
                  <p className="text-sm text-slate-400">Peak activity</p>
                </div>
              </div>
            </div>
          </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Main Charts */}
          <div className="lg:col-span-2 space-y-6 lg:space-y-8">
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

            {/* Quick Insights */}
            <Card className="p-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5" />
                Quick Insights
              </h3>
              <div className="space-y-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Best day</span>
                  <span className="font-medium">{data?.topDay || 'Saturday'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Avg per day</span>
                  <span className="font-medium">${((data?.totalEarnings || 0) / 7).toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Peak hour</span>
                  <span className="font-medium">{data?.topHour || '8 PM'}</span>
                </div>
              </div>
            </Card>

            {/* Export Analytics */}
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
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}