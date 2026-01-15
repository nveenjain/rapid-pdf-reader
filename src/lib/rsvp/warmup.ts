/**
 * Warm-up Speed Ramping Module
 *
 * Provides functions for calculating WPM during warm-up phase,
 * allowing readers to gradually ramp up to their target reading speed.
 */

import type { WarmupSettings, WarmupEasing } from '@/types';

/**
 * Default warm-up settings
 */
const DEFAULT_WARMUP_SETTINGS: WarmupSettings = {
  enabled: true,
  durationMs: 10000, // 10 seconds warm-up
  startingWPMRatio: 0.3, // Start at 30% of target WPM
  curve: 'easeOut',
};

/**
 * Apply easing curve to progress value.
 *
 * @param progress - Progress value between 0 and 1
 * @param curve - Easing curve to apply
 * @returns Eased progress value between 0 and 1
 */
export function applyEasing(
  progress: number,
  curve: WarmupEasing
): number {
  // Clamp progress to 0-1 range
  const clampedProgress = Math.max(0, Math.min(1, progress));

  switch (curve) {
    case 'linear':
      return clampedProgress;

    case 'easeIn':
      // Quadratic ease-in: starts slow, accelerates
      return clampedProgress * clampedProgress;

    case 'easeOut':
      // Quadratic ease-out: starts fast, decelerates
      return 1 - (1 - clampedProgress) * (1 - clampedProgress);

    case 'easeInOut':
      // Quadratic ease-in-out: starts slow, accelerates, then decelerates
      if (clampedProgress < 0.5) {
        return 2 * clampedProgress * clampedProgress;
      }
      return 1 - Math.pow(-2 * clampedProgress + 2, 2) / 2;

    default:
      return clampedProgress;
  }
}

/**
 * Calculate current WPM during warm-up phase.
 *
 * During warm-up, the reading speed gradually increases from the starting
 * WPM (a ratio of the target) to the full target WPM over the specified
 * duration, following the configured easing curve.
 *
 * @param targetWPM - The target WPM to reach
 * @param elapsedMs - Time elapsed since warm-up started (in milliseconds)
 * @param settings - Warm-up settings
 * @returns Current WPM during warm-up (or target WPM if warm-up is complete/disabled)
 */
export function calculateWarmupWPM(
  targetWPM: number,
  elapsedMs: number,
  settings: WarmupSettings
): number {
  // If warm-up is disabled, return target WPM immediately
  if (!settings.enabled) {
    return targetWPM;
  }

  // If warm-up is complete, return target WPM
  if (elapsedMs >= settings.durationMs) {
    return targetWPM;
  }

  // Calculate raw progress (0-1)
  const rawProgress = elapsedMs / settings.durationMs;

  // Apply easing curve to get smooth progress
  const easedProgress = applyEasing(rawProgress, settings.curve);

  // Calculate starting WPM based on ratio
  const startingWPM = targetWPM * settings.startingWPMRatio;

  // Interpolate between starting and target WPM
  const currentWPM = startingWPM + (targetWPM - startingWPM) * easedProgress;

  // Ensure WPM is at least 1 and doesn't exceed target
  return Math.max(1, Math.min(targetWPM, Math.round(currentWPM)));
}

/**
 * Check if warm-up is complete.
 *
 * @param elapsedMs - Time elapsed since warm-up started (in milliseconds)
 * @param settings - Warm-up settings
 * @returns True if warm-up is complete or disabled
 */
export function isWarmupComplete(
  elapsedMs: number,
  settings: WarmupSettings
): boolean {
  // Warm-up is "complete" if disabled or time has elapsed
  return !settings.enabled || elapsedMs >= settings.durationMs;
}

/**
 * Get warm-up progress as a value between 0 and 1.
 *
 * @param elapsedMs - Time elapsed since warm-up started (in milliseconds)
 * @param settings - Warm-up settings
 * @returns Progress value from 0 (just started) to 1 (complete)
 */
export function getWarmupProgress(
  elapsedMs: number,
  settings: WarmupSettings
): number {
  // If disabled, always return 1 (complete)
  if (!settings.enabled) {
    return 1;
  }

  // If duration is 0 or negative, return 1 (complete)
  if (settings.durationMs <= 0) {
    return 1;
  }

  // Calculate and clamp progress to 0-1
  return Math.max(0, Math.min(1, elapsedMs / settings.durationMs));
}

/**
 * Get default warm-up settings.
 *
 * @returns Default WarmupSettings object
 */
export function getDefaultWarmupSettings(): WarmupSettings {
  return { ...DEFAULT_WARMUP_SETTINGS };
}

/**
 * Create warm-up settings with custom values merged with defaults.
 *
 * @param overrides - Partial settings to override defaults
 * @returns Complete WarmupSettings object
 */
export function createWarmupSettings(
  overrides: Partial<WarmupSettings> = {}
): WarmupSettings {
  return {
    ...DEFAULT_WARMUP_SETTINGS,
    ...overrides,
  };
}

/**
 * Validate warm-up settings.
 *
 * @param settings - Settings to validate
 * @returns Object with isValid flag and any error messages
 */
export function validateWarmupSettings(settings: WarmupSettings): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (settings.durationMs < 0) {
    errors.push('durationMs must be non-negative');
  }

  if (settings.startingWPMRatio < 0 || settings.startingWPMRatio > 1) {
    errors.push('startingWPMRatio must be between 0 and 1');
  }

  const validCurves = ['linear', 'easeIn', 'easeOut', 'easeInOut'];
  if (!validCurves.includes(settings.curve)) {
    errors.push(`curve must be one of: ${validCurves.join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Calculate the display duration for a word at the current warm-up WPM.
 *
 * @param targetWPM - The target WPM to reach
 * @param elapsedMs - Time elapsed since warm-up started
 * @param settings - Warm-up settings
 * @returns Display duration in milliseconds for one word
 */
export function calculateWarmupWordDuration(
  targetWPM: number,
  elapsedMs: number,
  settings: WarmupSettings
): number {
  const currentWPM = calculateWarmupWPM(targetWPM, elapsedMs, settings);

  // Convert WPM to milliseconds per word
  // WPM = words per minute = words per 60000 ms
  // ms per word = 60000 / WPM
  return Math.round(60000 / currentWPM);
}
