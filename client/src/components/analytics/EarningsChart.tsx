import React, { useMemo } from 'react';
import { TrendingUp, DollarSign } from 'lucide-react';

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
      name: new Date(item.date).toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      }),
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
    const avgDaily = totalEarnings / processedData.length;
    
    // Calculate trend (compare first half vs second half)
    const midPoint = Math.floor(processedData.length / 2);
    const firstHalf = processedData.slice(0, midPoint);
    const secondHalf = processedData.slice(midPoint);
    
    const firstHalfAvg = firstHalf.reduce((sum, item) => sum + item.earnings, 0) / firstHalf.length;
    const secondHalfAvg = secondHalf.reduce((sum, item) => sum + item.earnings, 0) / secondHalf.length;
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
    <div className="glass-smooth p-6 border border-emerald-500/20">
      {/* Header with summary stats */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            Earnings Over Time
          </h3>
          <p className="text-sm text-slate-400">Daily earning trends for {timeframe}</p>
        </div>
        
        {summaryStats.hasData && (
          <div className="text-right">
            <div className="flex items-center gap-1 text-emerald-300 text-sm font-medium">
              <DollarSign className="w-4 h-4" />
              ${summaryStats.totalEarnings.toFixed(2)}
            </div>
            <div className="text-xs text-slate-400">
              {summaryStats.totalTips} tips • ${summaryStats.avgDaily.toFixed(2)}/day
            </div>
            {Math.abs(summaryStats.trend) > 1 && (
              <div className={`text-xs font-medium ${summaryStats.trend > 0 ? 'text-green-400' : 'text-red-400'}`}>
                {summaryStats.trend > 0 ? '+' : ''}{summaryStats.trend.toFixed(1)}% trend
              </div>
            )}
          </div>
        )}
      </div>
      
      {/* Chart area */}
      <div className="h-64 w-full relative">
        {summaryStats.hasData ? (
          <div className="h-full flex items-end justify-between gap-1">
            {processedData.map((item, index) => {
              const height = ((item.earnings || 0) / maxEarnings) * 100;
              const isWeekend = new Date(item.date).getDay() % 6 === 0;
              
              return (
                <div key={index} className="flex-1 flex flex-col items-center group">
                  {/* Earnings label */}
                  {item.earnings > 0 && (
                    <div className="text-xs text-emerald-300 mb-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      ${item.earnings.toFixed(2)}
                    </div>
                  )}
                  
                  {/* Bar */}
                  <div 
                    className={`w-full rounded-t transition-all duration-300 hover:scale-110 ${
                      isWeekend 
                        ? 'bg-gradient-to-t from-teal-500 to-teal-300 hover:from-teal-400 hover:to-teal-200' 
                        : 'bg-gradient-to-t from-emerald-500 to-emerald-300 hover:from-emerald-400 hover:to-emerald-200'
                    } ${height === 0 ? 'bg-slate-700' : ''}`}
                    style={{ 
                      height: `${Math.max(height, 2)}%`,
                      minHeight: height === 0 ? '2px' : '8px'
                    }}
                  />
                  
                  {/* Date label */}
                  <div className={`text-xs mt-2 transition-all duration-300 ${
                    timeframe === '7d' 
                      ? 'text-slate-300' 
                      : timeframe === '30d'
                      ? 'text-slate-400 rotate-45 origin-left'
                      : 'text-slate-500 text-[10px] rotate-45 origin-left'
                  }`}>
                    {timeframe === '90d' ? item.name.replace(' ', '') : item.name}
                  </div>
                  
                  {/* Tooltip info */}
                  {item.tips > 0 && (
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black/80 backdrop-blur-sm text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                      <div className="text-center">
                        <div className="font-medium">${item.earnings.toFixed(2)}</div>
                        <div className="text-slate-300">{item.tips} tip{item.tips !== 1 ? 's' : ''}</div>
                        {item.avgTip > 0 && (
                          <div className="text-slate-400">${item.avgTip.toFixed(2)} avg</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="text-slate-500 text-4xl mb-2">📊</div>
              <p className="text-slate-400 text-sm">No earnings data yet</p>
              <p className="text-slate-500 text-xs mt-1">Tips will appear here once approved</p>
            </div>
          </div>
        )}
      </div>
      
      {/* Legend */}
      {summaryStats.hasData && (
        <div className="mt-4 pt-4 border-t border-slate-700 flex items-center justify-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-gradient-to-t from-emerald-500 to-emerald-300 rounded"></div>
            <span className="text-slate-300">Weekdays</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-gradient-to-t from-teal-500 to-teal-300 rounded"></div>
            <span className="text-slate-300">Weekends</span>
          </div>
        </div>
      )}
    </div>
  );
}