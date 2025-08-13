import React from 'react';
// Chart component for earnings visualization

interface EarningsData {
  date: string;
  amount: number;
}

interface EarningsChartProps {
  data: EarningsData[];
  timeframe: '7d' | '30d' | '90d';
}

export function EarningsChart({ data, timeframe }: EarningsChartProps) {
  // Transform data for chart
  const chartData = data.map(item => ({
    name: new Date(item.date).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    }),
    earnings: item.amount
  }));

  return (
    <div className="glass-smooth p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-white mb-1">Earnings Over Time</h3>
          <p className="text-sm text-slate-400">Daily earning trends for {timeframe}</p>
        </div>
      </div>
      
      <div className="h-64 w-full">
        {chartData.length > 0 ? (
          <div className="h-full flex items-end space-x-2">
            {chartData.map((item, index) => {
              const maxEarnings = Math.max(...chartData.map(d => d.earnings), 1);
              const height = ((item.earnings || 0) / maxEarnings) * 100;
              
              return (
                <div key={index} className="flex-1 flex flex-col items-center">
                  <div className="text-xs text-slate-400 mb-2">
                    ${(item.earnings || 0).toFixed(0)}
                  </div>
                  <div 
                    className="w-full bg-gradient-to-t from-emerald-500 to-emerald-300 rounded-t transition-all duration-300 hover:from-emerald-400 hover:to-emerald-200"
                    style={{ height: `${Math.max(height, 2)}%` }}
                  />
                  <div className="text-xs text-slate-500 mt-2 rotate-45 origin-left">
                    {item.name}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <p className="text-slate-400 text-sm">No earnings data available</p>
          </div>
        )}
      </div>
    </div>
  );
}