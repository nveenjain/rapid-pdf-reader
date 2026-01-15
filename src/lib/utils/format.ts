/**
 * Formatting Utilities
 * Helper functions for formatting durations, numbers, and dates
 */

/**
 * Formats a duration in milliseconds to a human-readable string.
 * @param ms Duration in milliseconds
 * @returns Formatted string (e.g., "1h 23m", "45m 30s", "2m")
 */
export function formatDuration(ms: number): string {
  if (ms < 0) ms = 0;

  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) {
    const remainingHours = hours % 24;
    if (remainingHours > 0) {
      return `${days}d ${remainingHours}h`;
    }
    return `${days}d`;
  }

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    if (remainingMinutes > 0) {
      return `${hours}h ${remainingMinutes}m`;
    }
    return `${hours}h`;
  }

  if (minutes > 0) {
    const remainingSeconds = seconds % 60;
    if (remainingSeconds > 0 && minutes < 10) {
      return `${minutes}m ${remainingSeconds}s`;
    }
    return `${minutes}m`;
  }

  return `${seconds}s`;
}

/**
 * Formats a duration in seconds to a human-readable string.
 * @param seconds Duration in seconds
 * @returns Formatted string
 */
export function formatDurationSeconds(seconds: number): string {
  return formatDuration(seconds * 1000);
}

/**
 * Formats a number with thousand separators and optional decimal places.
 * @param n The number to format
 * @param decimals Number of decimal places (default: 0)
 * @returns Formatted string (e.g., "1,234", "1,234.56")
 */
export function formatNumber(n: number, decimals: number = 0): string {
  if (!Number.isFinite(n)) return '0';

  const options: Intl.NumberFormatOptions = {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  };

  return n.toLocaleString('en-US', options);
}

/**
 * Formats a number in a compact form for large numbers.
 * @param n The number to format
 * @returns Formatted string (e.g., "1.2K", "3.5M")
 */
export function formatNumberCompact(n: number): string {
  if (!Number.isFinite(n)) return '0';

  if (n >= 1_000_000) {
    return `${(n / 1_000_000).toFixed(1)}M`;
  }

  if (n >= 1_000) {
    return `${(n / 1_000).toFixed(1)}K`;
  }

  return formatNumber(n);
}

/**
 * Formats a date to a human-readable string.
 * @param date The date to format
 * @returns Formatted string (e.g., "Jan 15, 2024")
 */
export function formatDate(date: Date): string {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return 'Unknown';
  }

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Formats a date to show relative time (e.g., "Today", "Yesterday", "3 days ago").
 * @param date The date to format
 * @returns Relative time string
 */
export function formatRelativeDate(date: Date): string {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return 'Unknown';
  }

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffTime = today.getTime() - target.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  }

  if (diffDays === 1) {
    return 'Yesterday';
  }

  if (diffDays < 7) {
    return `${diffDays} days ago`;
  }

  if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return weeks === 1 ? '1 week ago' : `${weeks} weeks ago`;
  }

  return formatDate(date);
}

/**
 * Formats a date as a short string for charts (e.g., "Mon", "Jan 15").
 * @param date The date to format
 * @param includeMonth Whether to include the month
 * @returns Short date string
 */
export function formatDateShort(date: Date, includeMonth: boolean = false): string {
  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return '';
  }

  if (includeMonth) {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  }

  return date.toLocaleDateString('en-US', { weekday: 'short' });
}

/**
 * Formats a percentage value.
 * @param value The value (0-100 or 0-1)
 * @param isDecimal Whether the value is a decimal (0-1)
 * @returns Formatted percentage string
 */
export function formatPercentage(value: number, isDecimal: boolean = false): string {
  const percentage = isDecimal ? value * 100 : value;

  if (!Number.isFinite(percentage)) return '0%';

  return `${Math.round(percentage)}%`;
}

/**
 * Formats words per minute with the WPM suffix.
 * @param wpm Words per minute value
 * @returns Formatted WPM string
 */
export function formatWPM(wpm: number): string {
  if (!Number.isFinite(wpm) || wpm < 0) return '0 WPM';

  return `${formatNumber(Math.round(wpm))} WPM`;
}

/**
 * Converts a date to YYYY-MM-DD format string.
 * @param date The date to format
 * @returns Date string in YYYY-MM-DD format
 */
export function toDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}
