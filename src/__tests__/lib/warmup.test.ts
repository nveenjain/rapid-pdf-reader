/**
 * Unit tests for the warm-up speed ramping module
 */

import { describe, it, expect } from 'vitest';
import {
  calculateWarmupWPM,
  isWarmupComplete,
  getWarmupProgress,
  getDefaultWarmupSettings,
  applyEasing,
  createWarmupSettings,
  validateWarmupSettings,
  calculateWarmupWordDuration,
} from '@/lib/rsvp/warmup';
import type { WarmupSettings } from '@/types';

describe('applyEasing', () => {
  describe('linear curve', () => {
    it('should return progress unchanged for linear easing', () => {
      expect(applyEasing(0, 'linear')).toBe(0);
      expect(applyEasing(0.5, 'linear')).toBe(0.5);
      expect(applyEasing(1, 'linear')).toBe(1);
    });

    it('should maintain linearity at all points', () => {
      expect(applyEasing(0.25, 'linear')).toBe(0.25);
      expect(applyEasing(0.75, 'linear')).toBe(0.75);
    });
  });

  describe('easeIn curve', () => {
    it('should start slow and accelerate (quadratic)', () => {
      expect(applyEasing(0, 'easeIn')).toBe(0);
      expect(applyEasing(1, 'easeIn')).toBe(1);
    });

    it('should have progress below linear at midpoint', () => {
      // At 0.5, easeIn (quadratic) should be 0.25
      expect(applyEasing(0.5, 'easeIn')).toBe(0.25);
    });

    it('should be slower than linear in early phase', () => {
      const easeInProgress = applyEasing(0.3, 'easeIn');
      expect(easeInProgress).toBeLessThan(0.3);
    });
  });

  describe('easeOut curve', () => {
    it('should start fast and decelerate (quadratic)', () => {
      expect(applyEasing(0, 'easeOut')).toBe(0);
      expect(applyEasing(1, 'easeOut')).toBe(1);
    });

    it('should have progress above linear at midpoint', () => {
      // At 0.5, easeOut (quadratic) should be 0.75
      expect(applyEasing(0.5, 'easeOut')).toBe(0.75);
    });

    it('should be faster than linear in early phase', () => {
      const easeOutProgress = applyEasing(0.3, 'easeOut');
      expect(easeOutProgress).toBeGreaterThan(0.3);
    });
  });

  describe('edge cases', () => {
    it('should clamp negative progress to 0', () => {
      expect(applyEasing(-0.5, 'linear')).toBe(0);
      expect(applyEasing(-0.5, 'easeIn')).toBe(0);
      expect(applyEasing(-0.5, 'easeOut')).toBe(0);
    });

    it('should clamp progress above 1 to 1', () => {
      expect(applyEasing(1.5, 'linear')).toBe(1);
      expect(applyEasing(1.5, 'easeIn')).toBe(1);
      expect(applyEasing(1.5, 'easeOut')).toBe(1);
    });
  });
});

describe('calculateWarmupWPM', () => {
  const defaultSettings: WarmupSettings = {
    enabled: true,
    durationMs: 10000,
    startingWPMRatio: 0.3,
    curve: 'linear',
  };

  describe('with warm-up enabled', () => {
    it('should return starting WPM at time 0', () => {
      const targetWPM = 300;
      const result = calculateWarmupWPM(targetWPM, 0, defaultSettings);
      // 300 * 0.3 = 90
      expect(result).toBe(90);
    });

    it('should return target WPM after duration completes', () => {
      const targetWPM = 300;
      const result = calculateWarmupWPM(targetWPM, 10000, defaultSettings);
      expect(result).toBe(300);
    });

    it('should return target WPM when exceeding duration', () => {
      const targetWPM = 300;
      const result = calculateWarmupWPM(targetWPM, 15000, defaultSettings);
      expect(result).toBe(300);
    });

    it('should interpolate linearly at midpoint with linear curve', () => {
      const targetWPM = 300;
      const result = calculateWarmupWPM(targetWPM, 5000, defaultSettings);
      // Starting: 90, Target: 300, midpoint: 90 + (300-90)*0.5 = 195
      expect(result).toBe(195);
    });
  });

  describe('with warm-up disabled', () => {
    const disabledSettings: WarmupSettings = {
      ...defaultSettings,
      enabled: false,
    };

    it('should return target WPM immediately when disabled', () => {
      const targetWPM = 300;
      expect(calculateWarmupWPM(targetWPM, 0, disabledSettings)).toBe(300);
      expect(calculateWarmupWPM(targetWPM, 5000, disabledSettings)).toBe(300);
    });
  });

  describe('with easeIn curve', () => {
    const easeInSettings: WarmupSettings = {
      ...defaultSettings,
      curve: 'easeIn',
    };

    it('should progress slower initially with easeIn', () => {
      const targetWPM = 300;
      const linearResult = calculateWarmupWPM(targetWPM, 5000, defaultSettings);
      const easeInResult = calculateWarmupWPM(targetWPM, 5000, easeInSettings);
      // easeIn should be slower (lower WPM) at midpoint
      expect(easeInResult).toBeLessThan(linearResult);
    });
  });

  describe('with easeOut curve', () => {
    const easeOutSettings: WarmupSettings = {
      ...defaultSettings,
      curve: 'easeOut',
    };

    it('should progress faster initially with easeOut', () => {
      const targetWPM = 300;
      const linearResult = calculateWarmupWPM(targetWPM, 5000, defaultSettings);
      const easeOutResult = calculateWarmupWPM(targetWPM, 5000, easeOutSettings);
      // easeOut should be faster (higher WPM) at midpoint
      expect(easeOutResult).toBeGreaterThan(linearResult);
    });
  });

  describe('edge cases', () => {
    it('should return at least 1 WPM', () => {
      const lowSettings: WarmupSettings = {
        ...defaultSettings,
        startingWPMRatio: 0,
      };
      const result = calculateWarmupWPM(10, 0, lowSettings);
      expect(result).toBeGreaterThanOrEqual(1);
    });

    it('should not exceed target WPM', () => {
      const result = calculateWarmupWPM(100, 10000, defaultSettings);
      expect(result).toBeLessThanOrEqual(100);
    });
  });
});

describe('isWarmupComplete', () => {
  const settings: WarmupSettings = {
    enabled: true,
    durationMs: 10000,
    startingWPMRatio: 0.3,
    curve: 'linear',
  };

  it('should return false when warm-up is in progress', () => {
    expect(isWarmupComplete(0, settings)).toBe(false);
    expect(isWarmupComplete(5000, settings)).toBe(false);
    expect(isWarmupComplete(9999, settings)).toBe(false);
  });

  it('should return true when warm-up duration is reached', () => {
    expect(isWarmupComplete(10000, settings)).toBe(true);
  });

  it('should return true when warm-up duration is exceeded', () => {
    expect(isWarmupComplete(15000, settings)).toBe(true);
  });

  it('should return true when warm-up is disabled', () => {
    const disabledSettings = { ...settings, enabled: false };
    expect(isWarmupComplete(0, disabledSettings)).toBe(true);
    expect(isWarmupComplete(5000, disabledSettings)).toBe(true);
  });
});

describe('getWarmupProgress', () => {
  const settings: WarmupSettings = {
    enabled: true,
    durationMs: 10000,
    startingWPMRatio: 0.3,
    curve: 'linear',
  };

  it('should return 0 at the start', () => {
    expect(getWarmupProgress(0, settings)).toBe(0);
  });

  it('should return 0.5 at midpoint', () => {
    expect(getWarmupProgress(5000, settings)).toBe(0.5);
  });

  it('should return 1 when complete', () => {
    expect(getWarmupProgress(10000, settings)).toBe(1);
  });

  it('should cap at 1 when exceeding duration', () => {
    expect(getWarmupProgress(15000, settings)).toBe(1);
  });

  it('should return 1 immediately when disabled', () => {
    const disabledSettings = { ...settings, enabled: false };
    expect(getWarmupProgress(0, disabledSettings)).toBe(1);
  });

  it('should return 1 when duration is 0', () => {
    const zeroDurationSettings = { ...settings, durationMs: 0 };
    expect(getWarmupProgress(0, zeroDurationSettings)).toBe(1);
  });

  it('should return 1 when duration is negative', () => {
    const negativeDurationSettings = { ...settings, durationMs: -100 };
    expect(getWarmupProgress(0, negativeDurationSettings)).toBe(1);
  });

  it('should clamp negative elapsed time to 0 progress', () => {
    expect(getWarmupProgress(-1000, settings)).toBe(0);
  });
});

describe('getDefaultWarmupSettings', () => {
  it('should return valid default settings', () => {
    const settings = getDefaultWarmupSettings();

    expect(settings).toHaveProperty('enabled');
    expect(settings).toHaveProperty('durationMs');
    expect(settings).toHaveProperty('startingWPMRatio');
    expect(settings).toHaveProperty('curve');
  });

  it('should return a new object each time', () => {
    const settings1 = getDefaultWarmupSettings();
    const settings2 = getDefaultWarmupSettings();

    expect(settings1).not.toBe(settings2);
    expect(settings1).toEqual(settings2);
  });

  it('should have reasonable default values', () => {
    const settings = getDefaultWarmupSettings();

    expect(settings.enabled).toBe(true);
    expect(settings.durationMs).toBeGreaterThan(0);
    expect(settings.startingWPMRatio).toBeGreaterThan(0);
    expect(settings.startingWPMRatio).toBeLessThan(1);
    expect(['linear', 'easeIn', 'easeOut', 'easeInOut']).toContain(settings.curve);
  });
});

describe('createWarmupSettings', () => {
  it('should return default settings when no overrides provided', () => {
    const settings = createWarmupSettings();
    const defaults = getDefaultWarmupSettings();

    expect(settings).toEqual(defaults);
  });

  it('should merge partial overrides with defaults', () => {
    const settings = createWarmupSettings({ durationMs: 5000 });

    expect(settings.durationMs).toBe(5000);
    expect(settings.enabled).toBe(true); // from defaults
  });

  it('should handle multiple overrides', () => {
    const settings = createWarmupSettings({
      enabled: false,
      durationMs: 20000,
      startingWPMRatio: 0.5,
    });

    expect(settings.enabled).toBe(false);
    expect(settings.durationMs).toBe(20000);
    expect(settings.startingWPMRatio).toBe(0.5);
  });
});

describe('validateWarmupSettings', () => {
  it('should validate correct settings', () => {
    const settings = getDefaultWarmupSettings();
    const result = validateWarmupSettings(settings);

    expect(result.isValid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('should reject negative duration', () => {
    const settings = createWarmupSettings({ durationMs: -1000 });
    const result = validateWarmupSettings(settings);

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain('durationMs must be non-negative');
  });

  it('should reject startingWPMRatio below 0', () => {
    const settings = createWarmupSettings({ startingWPMRatio: -0.5 });
    const result = validateWarmupSettings(settings);

    expect(result.isValid).toBe(false);
    expect(result.errors.some((e) => e.includes('startingWPMRatio'))).toBe(
      true
    );
  });

  it('should reject startingWPMRatio above 1', () => {
    const settings = createWarmupSettings({ startingWPMRatio: 1.5 });
    const result = validateWarmupSettings(settings);

    expect(result.isValid).toBe(false);
    expect(result.errors.some((e) => e.includes('startingWPMRatio'))).toBe(
      true
    );
  });

  it('should reject invalid curve', () => {
    const settings = {
      ...getDefaultWarmupSettings(),
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      curve: 'invalid' as any,
    };
    const result = validateWarmupSettings(settings);

    expect(result.isValid).toBe(false);
    expect(result.errors.some((e) => e.includes('curve'))).toBe(true);
  });

  it('should accumulate multiple errors', () => {
    const settings = {
      enabled: true,
      durationMs: -1000,
      startingWPMRatio: 2.0,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      curve: 'invalid' as any,
    };
    const result = validateWarmupSettings(settings);

    expect(result.isValid).toBe(false);
    expect(result.errors.length).toBe(3);
  });
});

describe('calculateWarmupWordDuration', () => {
  const settings: WarmupSettings = {
    enabled: true,
    durationMs: 10000,
    startingWPMRatio: 0.3,
    curve: 'linear',
  };

  it('should calculate longer duration at start of warm-up', () => {
    const targetWPM = 300;
    const durationAtStart = calculateWarmupWordDuration(targetWPM, 0, settings);
    const durationAtEnd = calculateWarmupWordDuration(
      targetWPM,
      10000,
      settings
    );

    // Lower WPM = longer duration
    expect(durationAtStart).toBeGreaterThan(durationAtEnd);
  });

  it('should match target WPM duration after warm-up', () => {
    const targetWPM = 300;
    const duration = calculateWarmupWordDuration(targetWPM, 10000, settings);

    // At 300 WPM, each word should take 60000/300 = 200ms
    expect(duration).toBe(200);
  });

  it('should calculate correct duration for starting WPM', () => {
    const targetWPM = 300;
    const duration = calculateWarmupWordDuration(targetWPM, 0, settings);

    // At 90 WPM (30% of 300), each word should take 60000/90 = 667ms
    expect(duration).toBeCloseTo(667, 0);
  });
});
