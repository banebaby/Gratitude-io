import React, { useMemo } from 'react';
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Activity, TrendingUp, Clock } from "lucide-react";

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
  
  // Key hours throughout the day - focusing on business hours
  const hours = ['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'];
  const hourValues = [6, 9, 12, 15, 18, 21];
  
  // Calculate intensity and statistics
  const { maxAmount, totalTips, peakTime } = useMemo(() => {
    const max = Math.max(...data.map(d => d.amount || 0), 1);
    const total = data.reduce((sum, d) => sum + (d.count || 0), 0);
    const peak = data.reduce((max, d) => (d.amount > (max?.amount || 0) ? d : max), data[0]);
    
    return {
      maxAmount: max,
      totalTips: total,
      peakTime: peak ? { day: days[peak.day], hour: peak.hour } : null
    };
  }, [data]);
  
  const getIntensity = (dayIndex: number, hour: number) => {
    const entry = data.find(d => d.day === dayIndex && d.hour === hour);
    if (!entry || !entry.amount) return 0;
    
    const ratio = entry.amount / maxAmount;
    if (ratio >= 0.75) return 4;
    if (ratio >= 0.5) return 3;
    if (ratio >= 0.25) return 2;
    if (ratio >= 0.1) return 1;
    return 0;
  };
  
  const getIntensityColor = (intensity: number) => {
    switch (intensity) {
      case 4: return 'bg-gradient-to-br from-emerald-500 to-teal-500 border-emerald-400 shadow-emerald-500/50 shadow-lg';
      case 3: return 'bg-gradient-to-br from-emerald-400 to-teal-400 border-emerald-300';
      case 2: return 'bg-gradient-to-br from-emerald-300/80 to-teal-300/80 border-emerald-200';
      case 1: return 'bg-emerald-200/40 border-emerald-100/50';
      default: return 'bg-slate-800/30 border-slate-700/30';
    }
  };

  return (
    <div className="glass-smooth p-6 space-y-6">
      {/* Header with stats */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex items-center justify-center">
              <Activity className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">Activity Patterns</h3>
              <p className="text-sm text-slate-400">When tips are most frequent</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400">Low</span>
            <div className="flex gap-0.5">
              {[0, 1, 2, 3, 4].map(level => (
                <div
                  key={level}
                  className={cn(
                    "w-3 h-3 rounded-sm border transition-all duration-200",
                    getIntensityColor(level)
                  )}
                />
              ))}
            </div>
            <span className="text-slate-400">High</span>
          </div>
        </div>
        
        {/* Quick Stats */}
        {peakTime && (
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span className="text-xs text-slate-400">Peak Day</span>
              </div>
              <p className="text-sm font-semibold text-white">{peakTime.day}</p>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-3 border border-slate-700/50">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-teal-400" />
                <span className="text-xs text-slate-400">Peak Hour</span>
              </div>
              <p className="text-sm font-semibold text-white">{peakTime.hour}:00</p>
            </div>
          </div>
        )}
      </div>
      
      {/* Heatmap Grid */}
      <div className="bg-slate-900/30 rounded-lg p-4 border border-slate-700/30">
        <div className="space-y-2">
          {/* Hours header */}
          <div className="grid grid-cols-7 gap-1.5 text-xs text-slate-400">
            <div className="w-10"></div>
            {hours.map(hour => (
              <div key={hour} className="text-center font-medium text-[10px] sm:text-xs">
                {hour}
              </div>
            ))}
          </div>
          
          {/* Heatmap grid */}
          {days.map((day, dayIndex) => (
            <div key={day} className="grid grid-cols-7 gap-1.5 items-center">
              <div className="text-[10px] sm:text-xs font-medium text-slate-300 w-10 text-right pr-1">
                {day}
              </div>
              {hourValues.map(hour => {
                const intensity = getIntensity(dayIndex, hour);
                const entry = data.find(d => d.day === dayIndex && d.hour === hour);
                const hasData = entry && entry.count > 0;
                
                return (
                  <div
                    key={`${dayIndex}-${hour}`}
                    className={cn(
                      "aspect-square rounded transition-all duration-300 hover:scale-110 cursor-pointer relative group flex items-center justify-center",
                      "border",
                      getIntensityColor(intensity),
                      hasData && intensity >= 3 && "animate-pulse"
                    )}
                  >
                    {/* Show count for high-activity cells */}
                    {hasData && intensity >= 3 && (
                      <span className="text-[8px] font-bold text-white/90">
                        {entry.count}
                      </span>
                    )}
                    
                    {/* Enhanced tooltip */}
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-slate-900 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 z-20 pointer-events-none shadow-xl border border-slate-700">
                      <div className="font-semibold mb-1">{day} {hour}:00</div>
                      <div className="space-y-0.5">
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-400">Amount:</span>
                          <span className="font-medium text-emerald-400">${(entry?.amount || 0).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-slate-400">Tips:</span>
                          <span className="font-medium">{entry?.count || 0}</span>
                        </div>
                        {hasData && (
                          <div className="flex justify-between gap-3 pt-1 border-t border-slate-700">
                            <span className="text-slate-400">Avg:</span>
                            <span className="font-medium text-teal-400">
                              ${((entry.amount / entry.count) || 0).toFixed(2)}
                            </span>
                          </div>
                        )}
                      </div>
                      {/* Tooltip arrow */}
                      <div className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-2 h-2 bg-slate-900 border-r border-b border-slate-700 rotate-45"></div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      
      {/* Footer info */}
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-slate-400">
          <Activity className="w-3 h-3" />
          <span>{totalTips} total tips tracked</span>
        </div>
        <span className="text-slate-500">Hover cells for details</span>
      </div>
    </div>
  );
}