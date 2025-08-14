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
  // Process and optimize chart data
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return [];
    
    return data.map(item => ({
      date: item.date,
      name: (() => {
        // Improved date formatting with better mobile readability
        const date = new Date(item.date);
        if (timeframe === '7d') {
          return date.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
        } else if (timeframe === '30d') {
          return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } else {
          return date.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
        }
      })(),
      earnings: item.amount || 0,
      tips: item.tips || 0,
      avgTip: item.avgTip || 0
    }));
  }, [data]);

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
      {/* Header with summary stats - responsive layout */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg md:text-xl font-semibold text-white mb-1 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            <span className="truncate">Earnings Over Time</span>
          </h3>
          <p className="text-sm text-slate-400">Daily earning trends for {timeframe}</p>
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
      
      {/* Chart area - completely redesigned for better performance and visuals */}
      <div className="h-48 md:h-64 lg:h-72 w-full relative overflow-hidden">
        {summaryStats.hasData ? (
          <div className="h-full flex items-end justify-between gap-0.5 md:gap-1 px-1">
            {processedData.map((item, index) => {
              const height = ((item.earnings || 0) / maxEarnings) * 100;
              const isWeekend = new Date(item.date).getDay() === 0 || new Date(item.date).getDay() === 6;
              const hasEarnings = item.earnings > 0;
              
              return (
                <div key={`earnings-${index}-${item.date}`} className="flex-1 flex flex-col items-center group relative min-w-0">
                  {/* Bar with enhanced animations and proper height scaling */}
                  <div 
                    className={`w-full max-w-full rounded-t-sm md:rounded-t transition-all duration-500 ease-out group-hover:scale-x-110 group-hover:scale-y-105 shadow-lg relative overflow-hidden animate-earnings-bar ${
                      hasEarnings 
                        ? isWeekend 
                          ? 'bg-gradient-to-t from-teal-600/90 via-teal-500/80 to-teal-300/70 hover:from-teal-500 hover:via-teal-400 hover:to-teal-200 shadow-teal-500/40' 
                          : 'bg-gradient-to-t from-emerald-600/90 via-emerald-500/80 to-emerald-300/70 hover:from-emerald-500 hover:via-emerald-400 hover:to-emerald-200 shadow-emerald-500/40'
                        : 'bg-slate-700/30 border border-slate-600/20 hover:bg-slate-600/40'
                    }`}
                    style={{ 
                      height: `${Math.max(height, hasEarnings ? 12 : 3)}%`,
                      minHeight: hasEarnings ? '12px' : '3px',
                      animationDelay: `${index * 80}ms`
                    }}
                    data-testid={`earnings-bar-${index}`}
                  >
                    {/* Subtle shine effect for bars with earnings */}
                    {hasEarnings && (
                      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 transform -skew-x-12" />
                    )}
                    
                    {/* Amount display for significant earnings */}
                    {hasEarnings && item.earnings >= maxEarnings * 0.3 && (
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <span className="text-[10px] md:text-xs font-bold text-white drop-shadow-lg">
                          ${item.earnings.toFixed(0)}
                        </span>
                      </div>
                    )}
                  </div>
                  
                  {/* Date label with better spacing and readability */}
                  <div className={`mt-2 md:mt-3 transition-all duration-300 text-center leading-tight font-medium transform group-hover:scale-105 ${
                    timeframe === '7d' 
                      ? 'text-slate-300 text-xs md:text-sm' 
                      : timeframe === '30d'
                      ? 'text-slate-400 text-[10px] md:text-xs'
                      : 'text-slate-500 text-[9px] md:text-[10px]'
                  }`}>
                    <span className="block whitespace-nowrap">
                      {item.name}
                    </span>
                  </div>
                  
                  {/* Enhanced mobile-friendly tooltip */}
                  {hasEarnings && (
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-3 px-3 py-2 bg-black/95 backdrop-blur text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-30 shadow-xl border border-emerald-500/30 whitespace-nowrap">
                      <div className="text-center space-y-0.5">
                        <div className="font-bold text-emerald-300 text-sm">${item.earnings.toFixed(2)}</div>
                        <div className="text-slate-200">{item.tips} tip{item.tips !== 1 ? 's' : ''}</div>
                        {item.avgTip > 0 && (
                          <div className="text-slate-300">${item.avgTip.toFixed(2)} avg</div>
                        )}
                      </div>
                      {/* Enhanced tooltip arrow */}
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px">
                        <div className="w-2 h-2 bg-black/95 border-b border-r border-emerald-500/30 rotate-45"></div>
                      </div>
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
      
      {/* Enhanced Legend and Summary */}
      {summaryStats.hasData && (
        <div className="mt-6 pt-4 border-t border-emerald-500/20">
          <div className="flex items-center justify-center gap-6 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gradient-to-t from-emerald-600/90 to-emerald-300/70 rounded-sm shadow-emerald-500/40 shadow-sm"></div>
              <span className="text-slate-300 font-medium">Weekdays</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-gradient-to-t from-teal-600/90 to-teal-300/70 rounded-sm shadow-teal-500/40 shadow-sm"></div>
              <span className="text-slate-300 font-medium">Weekends</span>
            </div>
          </div>
          
          {/* Quick Performance Stats */}
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-4 text-center">
            <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-2 md:p-3">
              <div className="text-emerald-300 font-bold text-sm md:text-base">
                {Math.max(...processedData.map(d => d.tips))}
              </div>
              <div className="text-slate-400 text-xs">Best Day Tips</div>
            </div>
            <div className="bg-teal-500/10 border border-teal-500/20 rounded-lg p-2 md:p-3">
              <div className="text-teal-300 font-bold text-sm md:text-base">
                ${Math.max(...processedData.map(d => d.earnings)).toFixed(0)}
              </div>
              <div className="text-slate-400 text-xs">Best Day Earnings</div>
            </div>
            <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-lg p-2 md:p-3">
              <div className="text-cyan-300 font-bold text-sm md:text-base">
                {processedData.filter(d => d.earnings > 0).length}
              </div>
              <div className="text-slate-400 text-xs">Active Days</div>
            </div>
            <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-2 md:p-3">
              <div className="text-purple-300 font-bold text-sm md:text-base">
                {summaryStats.trend > 0 ? '+' : ''}{summaryStats.trend.toFixed(0)}%
              </div>
              <div className="text-slate-400 text-xs">Trend</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}