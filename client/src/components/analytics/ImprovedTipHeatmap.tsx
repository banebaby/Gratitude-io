import React from 'react';
import { cn } from "@/lib/utils";

interface HeatmapData {
  hour: number;
  day: number;
  count: number;
  amount: number;
}

interface ImprovedTipHeatmapProps {
  data: HeatmapData[];
}

export function ImprovedTipHeatmap({ data }: ImprovedTipHeatmapProps) {
  // Days of the week (0 = Sunday, 1 = Monday, etc.)
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  // Simplified time periods for better visual clarity
  const timeSlots = [
    { label: 'Morning', hours: [6, 7, 8, 9, 10, 11], displayHour: '6AM-12PM' },
    { label: 'Afternoon', hours: [12, 13, 14, 15, 16, 17], displayHour: '12PM-6PM' },
    { label: 'Evening', hours: [18, 19, 20, 21, 22, 23], displayHour: '6PM-12AM' },
    { label: 'Night', hours: [0, 1, 2, 3, 4, 5], displayHour: '12AM-6AM' },
  ];
  
  // Calculate maximum values for intensity scaling
  const maxAmount = Math.max(...data.map(d => d.amount || 0), 1);
  
  const getSlotData = (dayIndex: number, timeSlot: typeof timeSlots[0]) => {
    const slotEntries = data.filter(d => 
      d.day === dayIndex && timeSlot.hours.includes(d.hour)
    );
    
    const totalAmount = slotEntries.reduce((sum, entry) => sum + (entry.amount || 0), 0);
    const totalCount = slotEntries.reduce((sum, entry) => sum + (entry.count || 0), 0);
    
    return { totalAmount, totalCount, entries: slotEntries };
  };
  
  const getIntensity = (amount: number) => {
    if (amount === 0) return 0;
    const ratio = amount / maxAmount;
    if (ratio >= 0.75) return 4; // Highest activity
    if (ratio >= 0.50) return 3; // High activity
    if (ratio >= 0.25) return 2; // Medium activity  
    if (ratio >= 0.10) return 1; // Low activity
    return 0; // No activity
  };
  
  const getIntensityColor = (intensity: number) => {
    switch (intensity) {
      case 4: return 'bg-emerald-500 border-emerald-400 shadow-lg shadow-emerald-500/30'; // Highest
      case 3: return 'bg-emerald-400 border-emerald-300 shadow-md shadow-emerald-400/25'; // High
      case 2: return 'bg-emerald-300 border-emerald-200 shadow shadow-emerald-300/20'; // Medium
      case 1: return 'bg-emerald-200 border-emerald-100 shadow-sm shadow-emerald-200/15'; // Low
      default: return 'bg-slate-800/50 border-slate-600/30 hover:bg-slate-700/50'; // None
    }
  };

  const formatTooltip = (dayIndex: number, timeSlot: typeof timeSlots[0], slotData: ReturnType<typeof getSlotData>) => {
    const day = days[dayIndex];
    return `${day} ${timeSlot.displayHour}\n$${slotData.totalAmount.toFixed(2)} from ${slotData.totalCount} tips`;
  };

  const totalRevenue = data.reduce((sum, entry) => sum + (entry.amount || 0), 0);
  const totalTips = data.reduce((sum, entry) => sum + (entry.count || 0), 0);

  return (
    <div className="glass-smooth p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-white mb-1">Tip Activity Heatmap</h3>
          <p className="text-sm text-slate-400">Revenue patterns across the week - optimized for better insights</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-400">Less</span>
          <div className="flex gap-1">
            {[0, 1, 2, 3, 4].map(level => (
              <div
                key={level}
                className={cn(
                  "w-3 h-3 rounded border transition-all duration-200",
                  getIntensityColor(level)
                )}
              />
            ))}
          </div>
          <span className="text-slate-400">More</span>
        </div>
      </div>
      
      <div className="space-y-3">
        {/* Time slots header */}
        <div className="grid grid-cols-5 gap-3 text-xs text-slate-300 font-medium">
          <div className="w-16"></div>
          {timeSlots.map(slot => (
            <div key={slot.label} className="text-center px-2">
              <div className="font-semibold">{slot.label}</div>
              <div className="text-slate-500 text-xs">{slot.displayHour}</div>
            </div>
          ))}
        </div>
        
        {/* Heatmap grid rows */}
        <div className="space-y-2">
          {days.map((day, dayIndex) => (
            <div key={day} className="grid grid-cols-5 gap-3 items-center">
              <div className="text-sm font-medium text-slate-300 w-16 text-right pr-3">
                {day}
              </div>
              {timeSlots.map(timeSlot => {
                const slotData = getSlotData(dayIndex, timeSlot);
                const intensity = getIntensity(slotData.totalAmount);
                
                return (
                  <div
                    key={`${dayIndex}-${timeSlot.label}`}
                    className={cn(
                      "h-12 rounded-lg border-2 transition-all duration-300 hover:scale-105 cursor-pointer relative group",
                      getIntensityColor(intensity)
                    )}
                    title={formatTooltip(dayIndex, timeSlot, slotData)}
                  >
                    {/* Enhanced tooltip */}
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-black/90 backdrop-blur text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-200 z-50 whitespace-nowrap pointer-events-none border border-white/10">
                      <div className="font-medium">{day} • {timeSlot.displayHour}</div>
                      <div className="text-emerald-300">${slotData.totalAmount.toFixed(2)}</div>
                      <div className="text-slate-300">{slotData.totalCount} tips</div>
                      <div className="absolute top-full left-1/2 transform -translate-x-1/2 -mt-px">
                        <div className="w-2 h-2 bg-black/90 border border-white/10 rotate-45"></div>
                      </div>
                    </div>
                    
                    {/* Revenue amount display for high-activity cells */}
                    {intensity >= 2 && slotData.totalAmount > 0 && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-xs font-bold text-white drop-shadow-lg">
                          ${slotData.totalAmount.toFixed(0)}
                        </span>
                      </div>
                    )}
                    
                    {/* Activity indicator dot for highest activity */}
                    {intensity >= 4 && (
                      <div className="absolute top-1 right-1 w-2 h-2 bg-white/90 rounded-full shadow-sm"></div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      
      {/* Enhanced summary stats */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-white/10">
        <div className="text-center">
          <div className="text-2xl font-bold text-emerald-400">${totalRevenue.toFixed(2)}</div>
          <div className="text-xs text-slate-400">Total Revenue</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-teal-400">{totalTips}</div>
          <div className="text-xs text-slate-400">Total Tips</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-cyan-400">
            ${totalTips > 0 ? (totalRevenue / totalTips).toFixed(2) : '0.00'}
          </div>
          <div className="text-xs text-slate-400">Avg per Tip</div>
        </div>
      </div>
      
      {/* Best performance indicator */}
      {(() => {
        let bestDay = '';
        let bestSlot = '';
        let bestAmount = 0;
        
        days.forEach((day, dayIndex) => {
          timeSlots.forEach(timeSlot => {
            const slotData = getSlotData(dayIndex, timeSlot);
            if (slotData.totalAmount > bestAmount) {
              bestAmount = slotData.totalAmount;
              bestDay = day;
              bestSlot = timeSlot.label;
            }
          });
        });
        
        return bestAmount > 0 ? (
          <div className="mt-4 text-center text-sm text-slate-400">
            <span className="text-emerald-300 font-medium">Peak performance:</span> {bestDay} {bestSlot} (${bestAmount.toFixed(2)})
          </div>
        ) : null;
      })()}
    </div>
  );
}