/**
 * Utility functions for safe number formatting
 */

/**
 * Safely formats a number or string as currency
 * @param value - The value to format (number or string)
 * @param decimals - Number of decimal places (default: 2)
 * @returns Formatted currency string
 */
export function formatCurrency(value: number | string | undefined | null, decimals: number = 2): string {
  if (value === undefined || value === null) return '0.00';
  
  const numValue = typeof value === 'number' ? value : parseFloat(value.toString());
  
  if (!isFinite(numValue) || isNaN(numValue)) return '0.00';
  
  return numValue.toFixed(decimals);
}

/**
 * Safely formats a number with specified decimal places
 * @param value - The value to format (number or string)
 * @param decimals - Number of decimal places (default: 0)
 * @returns Formatted number string
 */
export function formatNumber(value: number | string | undefined | null, decimals: number = 0): string {
  if (value === undefined || value === null) return '0';
  
  const numValue = typeof value === 'number' ? value : parseFloat(value.toString());
  
  if (!isFinite(numValue) || isNaN(numValue)) return '0';
  
  return decimals > 0 ? numValue.toFixed(decimals) : Math.round(numValue).toString();
}

/**
 * Safely converts a value to a number
 * @param value - The value to convert
 * @param fallback - Fallback value if conversion fails (default: 0)
 * @returns Safe number value
 */
export function toSafeNumber(value: number | string | undefined | null, fallback: number = 0): number {
  if (value === undefined || value === null) return fallback;
  
  const numValue = typeof value === 'number' ? value : parseFloat(value.toString());
  
  return isFinite(numValue) && !isNaN(numValue) ? numValue : fallback;
}

/**
 * Formats a percentage with safe number handling
 * @param value - The percentage value
 * @param decimals - Number of decimal places (default: 1)
 * @returns Formatted percentage string
 */
export function formatPercentage(value: number | string | undefined | null, decimals: number = 1): string {
  const safeValue = toSafeNumber(value, 0);
  return safeValue.toFixed(decimals);
}

/**
 * Formats a 24-hour time value to 12-hour format (8 PM, 12 AM, etc.)
 * @param hour - Hour in 24-hour format (0-23)
 * @returns Formatted time string in 12-hour format
 */
export function formatTimeHour(hour: number): string {
  if (hour === 0) return '12 AM';
  if (hour === 12) return '12 PM';
  if (hour < 12) return `${hour} AM`;
  return `${hour - 12} PM`;
}

/**
 * Converts military time string (like "23:00") to 12-hour format
 * @param militaryTime - Time in HH:MM format
 * @returns Formatted time string in 12-hour format
 */
export function formatMilitaryTime(militaryTime: string): string {
  if (!militaryTime || typeof militaryTime !== 'string') return 'N/A';
  
  const [hourStr] = militaryTime.split(':');
  const hour = parseInt(hourStr, 10);
  
  if (isNaN(hour) || hour < 0 || hour > 23) return 'N/A';
  
  return formatTimeHour(hour);
}

/**
 * Formats date for consistent display across the app
 * @param date - Date string or Date object
 * @param options - Intl.DateTimeFormat options
 * @returns Formatted date string
 */
export function formatDate(date: string | Date, options?: Intl.DateTimeFormatOptions): string {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return 'Invalid Date';
    
    const defaultOptions: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric',
      ...options
    };
    
    return dateObj.toLocaleDateString('en-US', defaultOptions);
  } catch (error) {
    return 'Invalid Date';
  }
}