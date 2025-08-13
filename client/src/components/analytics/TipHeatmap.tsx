import React from 'react';
import { cn } from "@/lib/utils";

interface HeatmapData {
  hour: number;
  day: number;
  count: number;
  amount: number;
}

interface TipHeatmapProps {
  data: HeatmapData[];
}

export function TipHeatmap({ data }: TipHeatmapProps) {
  // Days of the week (0 = Sunday, 1 = Monday, etc.)
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Key hours throughout the day - simplified 6x7 grid as requested
  const hours = ['8AM', '12PM', '4PM', '6PM', '8PM', '10PM'];
  const hourValues = [8, 12, 16, 18, 20, 22];
  
  // Calculate maximum values for intensity scaling
  const maxAmount = Math.max(...data.map(d => d.amount || 0), 1);
  const maxCount = Math.max(...data.map(d => d.count || 0), 1);
  
  const getHeatmapEntry = (dayIndex: number, hour: number) => {
    return data.find(d => d.day === dayIndex && d.hour === hour);
  };
  
  const getIntensity = (dayIndex: number, hour: number) => {
    const entry = getHeatmapEntry(dayIndex, hour);
    if (!entry || !entry.amount) return 0;
    
    // Use amount for intensity calculation - more accurate for revenue insights
    const ratio = entry.amount / maxAmount;
    if (ratio >= 0.75) return 4; // Highest activity
    if (ratio >= 0.50) return 3; // High activity
    if (ratio >= 0.25) return 2; // Medium activity  
    if (ratio >= 0.10) return 1; // Low activity
    return 0; // No activity
  };
  
  const getIntensityColor = (intensity: number) => {
    switch (intensity) {
      case 4: return 'bg-emerald-500 border-emerald-400 shadow-emerald-500/50'; // Highest
      case 3: return 'bg-emerald-400 border-emerald-300 shadow-emerald-400/40'; // High
      case 2: return 'bg-emerald-300 border-emerald-200 shadow-emerald-300/30'; // Medium
      case 1: return 'bg-emerald-200 border-emerald-100 shadow-emerald-200/20'; // Low
      default: return 'bg-slate-100/10 border-slate-500/20'; // None
    }
  };

  const formatHour = (hour: number): string => {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    if (hour < 12) return `${hour} AM`;
    return `${hour - 12} PM`;
  };

  const formatTooltip = (dayIndex: number, hour: number) => {
    const entry = getHeatmapEntry(dayIndex, hour);
    const day = days[dayIndex];
    const tipCount = entry?.count || 0;
    const tipAmount = entry?.amount || 0;
    
    return `${day} at ${formatHour(hour)}\n${tipCount} tips • $${tipAmount.toFixed(2)}`;
  };

  return (
    <div className="glass-smooth p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-white mb-1">Tip Activity Heatmap</h3>
          <p className="text-sm text-slate-400">Revenue patterns across the week</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Less</span>
          <div className="flex gap-1">
            {[0, 1, 2, 3, 4].map(level => (
              <div
                key={level}
                className={cn(
                  "w-3 h-3 rounded border",
                  getIntensityColor(level)
                )}
              />
            ))}
          </div>
          <span className="text-slate-400">More</span>
        </div>
      </div>
      
      <div className="space-y-2">
        {/* Hours header row */}
        <div className="grid grid-cols-8 gap-2 text-xs text-slate-300 font-medium">
          <div className="w-10"></div>
          {hours.map(hour => (
            <div key={hour} className="text-center">
              {hour}
            </div>
          ))}
        </div>
        
        {/* Heatmap grid rows */}
        {days.map((day, dayIndex) => (
          <div key={day} className="grid grid-cols-8 gap-2 items-center">
            <div className="text-xs font-medium text-slate-300 w-10 text-right pr-2">
              {day}
            </div>
            {hourValues.map(hour => {
              const intensity = getIntensity(dayIndex, hour);
              const entry = getHeatmapEntry(dayIndex, hour);
              
              return (
                <div
                  key={`${dayIndex}-${hour}`}
                  className={cn(
                    "w-10 h-8 rounded border transition-all duration-300 hover:scale-110 cursor-pointer relative group shadow-sm",
                    getIntensityColor(intensity)
                  )}
                  title={formatTooltip(dayIndex, hour)}
                >
                  {/* Enhanced tooltip */}
                  <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-black/90 backdrop-blur text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 z-50 whitespace-nowrap pointer-events-none border border-white/10">
                    <div className="font-medium">{day} • {formatHour(hour)}</div>
                    <div className="text-emerald-300">${(entry?.amount || 0).toFixed(2)} from {entry?.count || 0} tips</div>
                    <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px">
                      <div className="w-2 h-2 bg-black/90 border border-white/10 rotate-45"></div>
                    </div>
                  </div>
                  
                  {/* Activity indicator dot for high activity */}
                  {intensity >= 3 && (
                    <div className="absolute top-0.5 right-0.5 w-1.5 h-1.5 bg-white/80 rounded-full"></div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      
      {/* Summary stats */}
      <div className="mt-6 flex items-center justify-between text-xs text-slate-400">
        <div>
          Shows peak earning hours based on verified tip amounts
        </div>
        <div className="flex gap-4">
          <span>Total: ${data.reduce((sum, entry) => sum + (entry.amount || 0), 0).toFixed(2)}</span>
          <span>Tips: {data.reduce((sum, entry) => sum + (entry.count || 0), 0)}</span>
        </div>
      </div>
    </div>
  );
}