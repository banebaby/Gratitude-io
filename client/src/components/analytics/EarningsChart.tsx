import React, { useMemo } from 'react';
import { TrendingUp, DollarSign } from 'lucide-react';
import { formatDate } from '@/lib/format';

interface EarningsData {
  date: string;
  amount: number;
  tips?: number;
  avgTip?: number;
}

interface EarningsChartProps {
  data: EarningsData[];
  timeframe: '7d' | '30d' | '90d';
}

export function EarningsChart({ data, timeframe }: EarningsChartProps) {
  // Streamlined data processing for maximum performance with 1000+ users
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    // Only show days with actual earnings for cleaner, more impressive visualization
    const earningsData = data.filter(item => item.amount > 0);
    
    return earningsData.map(item => ({
      date: item.date,
      name: (() => {
        const date = new Date(item.date);
        if (timeframe === '7d') {
          return date.toLocaleDateString('en-US', { weekday: 'short' });
        } else if (timeframe === '30d') {
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } else {
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
      })(),
      earnings: item.amount || 0,
      tips: item.tips || 0,
      avgTip: item.avgTip || 0,
      isWeekend: [0, 6].includes(new Date(item.date).getDay())
    }));
  }, [data, timeframe]);

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (processedData.length === 0) {
      return {
        totalEarnings: 0,
        totalTips: 0,
        avgDaily: 0,
        trend: 0,
        hasData: false
      };
    }

    const totalEarnings = processedData.reduce((sum, item) => sum + item.earnings, 0);
    const totalTips = processedData.reduce((sum, item) => sum + item.tips, 0);
    
    // CRITICAL FIX: Calculate average daily earnings correctly 
    // Only count days that have actual data (earnings > 0) to avoid diluting with zero days
    const daysWithEarnings = processedData.filter(item => item.earnings > 0).length;
    const avgDaily = daysWithEarnings > 0 ? totalEarnings / daysWithEarnings : 0;
    
    // Calculate trend (compare first half vs second half)
    const midPoint = Math.floor(processedData.length / 2);
    const firstHalf = processedData.slice(0, midPoint);
    const secondHalf = processedData.slice(midPoint);
    
    const firstHalfTotal = firstHalf.reduce((sum, item) => sum + item.earnings, 0);
    const secondHalfTotal = secondHalf.reduce((sum, item) => sum + item.earnings, 0);
    const firstHalfDays = firstHalf.filter(item => item.earnings > 0).length;
    const secondHalfDays = secondHalf.filter(item => item.earnings > 0).length;
    
    const firstHalfAvg = firstHalfDays > 0 ? firstHalfTotal / firstHalfDays : 0;
    const secondHalfAvg = secondHalfDays > 0 ? secondHalfTotal / secondHalfDays : 0;
    const trend = firstHalfAvg > 0 ? ((secondHalfAvg - firstHalfAvg) / firstHalfAvg) * 100 : 0;
    
    return {
      totalEarnings,
      totalTips,
      avgDaily,
      trend,
      hasData: totalEarnings > 0 || totalTips > 0
    };
  }, [processedData]);

  const maxEarnings = useMemo(() => {
    return Math.max(...processedData.map(d => d.earnings), 1);
  }, [processedData]);

  return (
    <div className="glass-smooth p-4 md:p-6 border border-emerald-500/20">
      {/* Enhanced Header with summary stats */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg md:text-xl font-semibold text-white mb-1 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <span className="truncate">Daily Performance</span>
          </h3>
          <p className="text-sm text-slate-400">
            {timeframe === '7d' ? 'Past week' : timeframe === '30d' ? 'Past month' : 'Past 3 months'} 
            {processedData.length > 0 ? ` • ${processedData.length} earning days` : ''}
          </p>
        </div>
        
        {summaryStats.hasData && (
          <div className="flex-shrink-0 text-left lg:text-right">
            <div className="flex items-center gap-1 text-emerald-300 text-base md:text-lg font-semibold mb-1">
              <DollarSign className="w-4 h-4 flex-shrink-0" />
              <span>${summaryStats.totalEarnings.toFixed(2)}</span>
            </div>
            <div className="text-xs md:text-sm text-slate-400 space-y-1">
              <div>{summaryStats.totalTips} tips • ${summaryStats.avgDaily.toFixed(2)}/day avg</div>
              {Math.abs(summaryStats.trend) > 1 && (
                <div className={`text-xs font-medium flex items-center gap-1 ${summaryStats.trend > 0 ? 'text-green-400' : 'text-red-400'}`}>
                  <span>{summaryStats.trend > 0 ? '↗' : '↘'}</span>
                  <span>{summaryStats.trend > 0 ? '+' : ''}{summaryStats.trend.toFixed(1)}% trend</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Chart area - enhanced for mobile and desktop */}
      <div className="h-48 md:h-64 lg:h-72 w-full relative overflow-hidden">
        {summaryStats.hasData ? (
          <div className="h-full flex items-end justify-start gap-1 md:gap-2 px-1 overflow-x-auto">
            {processedData.map((item, index) => {
              const height = Math.max(((item.earnings || 0) / maxEarnings) * 100, 8); // Minimum 8% height for visibility
              const hasEarnings = item.earnings > 0;
              const isWeekend = item.isWeekend || [0, 6].includes(new Date(item.date).getDay());
              
              return (
                <div key={index} className="flex-1 flex flex-col items-center group relative min-w-0">
                  {/* Earnings label - mobile responsive */}
                  {hasEarnings && (
                    <div className="text-[10px] md:text-xs text-emerald-300 mb-1 md:mb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 absolute bottom-full whitespace-nowrap bg-black/70 px-1 rounded z-10">
                      ${item.earnings.toFixed(2)}
                    </div>
                  )}
                  
                  {/* Bar - improved styling and responsiveness */}
                  <div 
                    className={`w-full max-w-full rounded-t-sm md:rounded-t transition-all duration-300 hover:scale-x-105 hover:scale-y-110 shadow-sm ${
                      hasEarnings 
                        ? isWeekend 
                          ? 'bg-gradient-to-t from-teal-600 via-teal-500 to-teal-300 hover:from-teal-500 hover:via-teal-400 hover:to-teal-200 shadow-teal-500/30' 
                          : 'bg-gradient-to-t from-emerald-600 via-emerald-500 to-emerald-300 hover:from-emerald-500 hover:via-emerald-400 hover:to-emerald-200 shadow-emerald-500/30'
                        : 'bg-slate-700/50 border-slate-600/30 border'
                    }`}
                    style={{ 
                      height: `${Math.max(height, hasEarnings ? 8 : 2)}%`,
                      minHeight: hasEarnings ? '8px' : '2px'
                    }}
                    data-testid={`earnings-bar-${index}`}
                  />
                  
                  {/* Compact date label with proper sizing */}
                  <div className="text-[9px] md:text-xs mt-1 text-center leading-tight font-medium text-slate-400 max-w-[40px] truncate">
                    {item.name}
                  </div>
                  
                  {/* Enhanced tooltip for desktop */}
                  {hasEarnings && (
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-slate-900/95 backdrop-blur-sm text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-20 shadow-xl border border-slate-700 hidden md:block">
                      <div className="text-center space-y-0.5">
                        <div className="font-semibold text-emerald-300">${item.earnings.toFixed(2)}</div>
                        <div className="text-slate-300">{item.tips} tip{item.tips !== 1 ? 's' : ''}</div>
                        {item.avgTip > 0 && (
                          <div className="text-slate-400">${item.avgTip.toFixed(2)} avg</div>
                        )}
                        <div className="text-[10px] text-slate-500">{item.name}</div>
                      </div>
                      {/* Tooltip arrow */}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-2 h-2 bg-slate-900 border-r border-b border-slate-700 rotate-45"></div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center px-4">
              <div className="text-slate-500 text-3xl md:text-4xl mb-2">📊</div>
              <p className="text-slate-400 text-sm md:text-base">No earnings data yet</p>
              <p className="text-slate-500 text-xs md:text-sm mt-1">Tips will appear here once approved</p>
            </div>
          </div>
        )}
      </div>
      
      {/* Enhanced Legend with performance insights */}
      {summaryStats.hasData && (
        <div className="mt-4 pt-4 border-t border-slate-700/50 flex items-center justify-between text-xs">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-gradient-to-t from-emerald-500 to-emerald-300 rounded shadow-sm shadow-emerald-500/30"></div>
              <span className="text-slate-300 font-medium">Weekdays</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-gradient-to-t from-teal-500 to-teal-300 rounded shadow-sm shadow-teal-500/30"></div>
              <span className="text-slate-300 font-medium">Weekends</span>
            </div>
          </div>
          <div className="text-slate-400 text-right">
            <div>Total: ${summaryStats.totalEarnings.toFixed(2)}</div>
          </div>
        </div>
      )}
    </div>
  );
}