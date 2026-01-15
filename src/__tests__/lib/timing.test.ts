import { describe, it, expect } from 'vitest';
import {
  calculateDuration,
  getPunctuationType,
  isLongWord,
  getDefaultSmartPauseSettings,
} from '@/lib/rsvp/timing';
import { SmartPauseSettings } from '@/types';

describe('getDefaultSmartPauseSettings', () => {
  it('should return default settings with correct multiplier values', () => {
    const settings = getDefaultSmartPauseSettings();

    expect(settings.enabled).toBe(true);
    expect(settings.sentenceEndMultiplier).toBe(2.5);
    expect(settings.commaMultiplier).toBe(1.5);
    expect(settings.longWordMultiplier).toBe(1.4);
    expect(settings.numberMultiplier).toBe(1.8);
    expect(settings.paragraphEndMultiplier).toBe(2.5);
  });
});

describe('getPunctuationType', () => {
  describe('sentence-ending punctuation', () => {
    it('should detect period as sentence end', () => {
      expect(getPunctuationType('word.')).toBe('sentence');
    });

    it('should detect exclamation mark as sentence end', () => {
      expect(getPunctuationType('word!')).toBe('sentence');
    });

    it('should detect question mark as sentence end', () => {
      expect(getPunctuationType('word?')).toBe('sentence');
    });
  });

  describe('clause punctuation', () => {
    it('should detect comma as clause', () => {
      expect(getPunctuationType('word,')).toBe('clause');
    });

    it('should detect semicolon as clause', () => {
      expect(getPunctuationType('word;')).toBe('clause');
    });

    it('should detect colon as clause', () => {
      expect(getPunctuationType('word:')).toBe('clause');
    });
  });

  describe('number detection', () => {
    it('should detect word containing numbers', () => {
      expect(getPunctuationType('123')).toBe('number');
    });

    it('should detect word with embedded number', () => {
      expect(getPunctuationType('test123')).toBe('number');
    });

    it('should detect word starting with number', () => {
      expect(getPunctuationType('1st')).toBe('number');
    });

    it('should prioritize number over punctuation', () => {
      // Number check happens before punctuation check
      expect(getPunctuationType('123.')).toBe('number');
      expect(getPunctuationType('2024,')).toBe('number');
    });
  });

  describe('no punctuation', () => {
    it('should return none for plain word', () => {
      expect(getPunctuationType('word')).toBe('none');
    });

    it('should return none for word with other punctuation', () => {
      expect(getPunctuationType('word-')).toBe('none');
      expect(getPunctuationType("word'")).toBe('none');
      expect(getPunctuationType('word"')).toBe('none');
    });
  });

  describe('edge cases', () => {
    it('should return none for empty string', () => {
      expect(getPunctuationType('')).toBe('none');
    });

    it('should handle single character', () => {
      expect(getPunctuationType('.')).toBe('sentence');
      expect(getPunctuationType(',')).toBe('clause');
      expect(getPunctuationType('5')).toBe('number');
      expect(getPunctuationType('a')).toBe('none');
    });
  });
});

describe('isLongWord', () => {
  describe('threshold detection', () => {
    it('should return false for words at threshold', () => {
      // 10 characters exactly should not be considered long (> not >=)
      expect(isLongWord('abcdefghij', 10)).toBe(false);
    });

    it('should return true for words above threshold', () => {
      // 11 characters should be considered long
      expect(isLongWord('abcdefghijk', 10)).toBe(true);
    });

    it('should return false for words below threshold', () => {
      expect(isLongWord('short', 10)).toBe(false);
    });
  });

  describe('punctuation stripping', () => {
    it('should not count punctuation in word length', () => {
      // "abcdefghij." has 10 alphanumeric chars, should not be long
      expect(isLongWord('abcdefghij.', 10)).toBe(false);
    });

    it('should correctly identify long word with punctuation', () => {
      // "abcdefghijk," has 11 alphanumeric chars, should be long
      expect(isLongWord('abcdefghijk,', 10)).toBe(true);
    });

    it('should handle multiple punctuation marks', () => {
      expect(isLongWord('abc...def!!!', 10)).toBe(false); // only 6 alphanumeric
      expect(isLongWord('abcdefghijk!!!', 10)).toBe(true); // 11 alphanumeric
    });

    it('should handle hyphens and apostrophes', () => {
      expect(isLongWord("mother-in-law's", 10)).toBe(true); // 12 alphanumeric
      expect(isLongWord("it's", 10)).toBe(false); // only 3 alphanumeric
    });
  });

  describe('custom threshold', () => {
    it('should respect different threshold values', () => {
      expect(isLongWord('hello', 4)).toBe(true); // 5 > 4
      expect(isLongWord('hello', 5)).toBe(false); // 5 is not > 5
      expect(isLongWord('hello', 6)).toBe(false); // 5 < 6
    });
  });

  describe('edge cases', () => {
    it('should return false for empty string', () => {
      expect(isLongWord('', 10)).toBe(false);
    });

    it('should return false for null/undefined-like empty input', () => {
      expect(isLongWord('', 0)).toBe(false);
    });

    it('should handle word that is only punctuation', () => {
      expect(isLongWord('...', 0)).toBe(false);
    });
  });
});

describe('calculateDuration', () => {
  const defaultSettings = getDefaultSmartPauseSettings();

  describe('base WPM calculation', () => {
    it('should calculate 200ms for 300 WPM', () => {
      const duration = calculateDuration('word', 300, defaultSettings);
      expect(duration).toBe(200);
    });

    it('should calculate 100ms for 600 WPM', () => {
      const duration = calculateDuration('word', 600, defaultSettings);
      expect(duration).toBe(100);
    });

    it('should calculate 500ms for 120 WPM', () => {
      const duration = calculateDuration('word', 120, defaultSettings);
      expect(duration).toBe(500);
    });

    it('should calculate 1000ms for 60 WPM', () => {
      const duration = calculateDuration('word', 60, defaultSettings);
      expect(duration).toBe(1000);
    });
  });

  describe('sentence-ending punctuation (2.5x)', () => {
    it('should apply 2.5x multiplier for period', () => {
      const duration = calculateDuration('word.', 300, defaultSettings);
      expect(duration).toBe(500); // 200ms * 2.5
    });

    it('should apply 2.5x multiplier for exclamation', () => {
      const duration = calculateDuration('word!', 300, defaultSettings);
      expect(duration).toBe(500);
    });

    it('should apply 2.5x multiplier for question mark', () => {
      const duration = calculateDuration('word?', 300, defaultSettings);
      expect(duration).toBe(500);
    });
  });

  describe('clause punctuation (1.5x)', () => {
    it('should apply 1.5x multiplier for comma', () => {
      const duration = calculateDuration('word,', 300, defaultSettings);
      expect(duration).toBe(300); // 200ms * 1.5
    });

    it('should apply 1.5x multiplier for semicolon', () => {
      const duration = calculateDuration('word;', 300, defaultSettings);
      expect(duration).toBe(300);
    });

    it('should apply 1.5x multiplier for colon', () => {
      const duration = calculateDuration('word:', 300, defaultSettings);
      expect(duration).toBe(300);
    });
  });

  describe('long words (1.4x)', () => {
    it('should apply 1.4x multiplier for words over 10 characters', () => {
      const duration = calculateDuration('extraordinary', 300, defaultSettings);
      expect(duration).toBe(280); // 200ms * 1.4
    });

    it('should not apply multiplier for words at 10 characters', () => {
      const duration = calculateDuration('abcdefghij', 300, defaultSettings); // exactly 10
      expect(duration).toBe(200);
    });

    it('should not apply multiplier for short words', () => {
      const duration = calculateDuration('short', 300, defaultSettings);
      expect(duration).toBe(200);
    });
  });

  describe('numbers (1.8x)', () => {
    it('should apply 1.8x multiplier for numeric words', () => {
      const duration = calculateDuration('123', 300, defaultSettings);
      expect(duration).toBe(360); // 200ms * 1.8
    });

    it('should apply 1.8x multiplier for words containing numbers', () => {
      const duration = calculateDuration('test123', 300, defaultSettings);
      expect(duration).toBe(360);
    });

    it('should apply 1.8x multiplier for year', () => {
      const duration = calculateDuration('2024', 300, defaultSettings);
      expect(duration).toBe(360);
    });
  });

  describe('paragraph breaks (2.5x)', () => {
    it('should apply 2.5x multiplier for paragraph end', () => {
      const duration = calculateDuration('word', 300, defaultSettings, true);
      expect(duration).toBe(500); // 200ms * 2.5
    });

    it('should not apply multiplier when isParagraphEnd is false', () => {
      const duration = calculateDuration('word', 300, defaultSettings, false);
      expect(duration).toBe(200);
    });

    it('should not apply multiplier when isParagraphEnd is undefined', () => {
      const duration = calculateDuration('word', 300, defaultSettings);
      expect(duration).toBe(200);
    });
  });

  describe('combined multipliers (use max, not multiply)', () => {
    it('should use max multiplier for sentence end + paragraph end', () => {
      // Both are 2.5x, max should be 2.5x (not 6.25x)
      const duration = calculateDuration('word.', 300, defaultSettings, true);
      expect(duration).toBe(500); // 200ms * 2.5
    });

    it('should use max multiplier for long word + clause punctuation', () => {
      // Long word is 1.4x, clause is 1.5x, should use 1.5x
      const duration = calculateDuration('extraordinary,', 300, defaultSettings);
      expect(duration).toBe(300); // 200ms * 1.5
    });

    it('should use max multiplier for long word + sentence end', () => {
      // Long word is 1.4x, sentence end is 2.5x, should use 2.5x
      const duration = calculateDuration('extraordinary.', 300, defaultSettings);
      expect(duration).toBe(500); // 200ms * 2.5
    });

    it('should use max multiplier for number + clause', () => {
      // Number is 1.8x, would be clause 1.5x but number takes priority
      // Since number check happens first, we get 1.8x
      const duration = calculateDuration('123,', 300, defaultSettings);
      expect(duration).toBe(360); // 200ms * 1.8
    });

    it('should use max multiplier for paragraph + long word', () => {
      // Paragraph is 2.5x, long word is 1.4x, should use 2.5x
      const duration = calculateDuration('extraordinary', 300, defaultSettings, true);
      expect(duration).toBe(500); // 200ms * 2.5
    });
  });

  describe('disabled smart pause', () => {
    const disabledSettings: SmartPauseSettings = {
      ...defaultSettings,
      enabled: false,
    };

    it('should return base duration when smart pause is disabled', () => {
      const duration = calculateDuration('word.', 300, disabledSettings);
      expect(duration).toBe(200); // No 2.5x multiplier
    });

    it('should ignore long words when disabled', () => {
      const duration = calculateDuration('extraordinary', 300, disabledSettings);
      expect(duration).toBe(200);
    });

    it('should ignore numbers when disabled', () => {
      const duration = calculateDuration('123', 300, disabledSettings);
      expect(duration).toBe(200);
    });

    it('should ignore paragraph breaks when disabled', () => {
      const duration = calculateDuration('word', 300, disabledSettings, true);
      expect(duration).toBe(200);
    });
  });

  describe('custom settings', () => {
    it('should respect custom sentence end multiplier', () => {
      const customSettings: SmartPauseSettings = {
        ...defaultSettings,
        sentenceEndMultiplier: 3.0,
      };
      const duration = calculateDuration('word.', 300, customSettings);
      expect(duration).toBe(600); // 200ms * 3.0
    });

    it('should respect custom comma multiplier', () => {
      const customSettings: SmartPauseSettings = {
        ...defaultSettings,
        commaMultiplier: 2.0,
      };
      const duration = calculateDuration('word,', 300, customSettings);
      expect(duration).toBe(400); // 200ms * 2.0
    });

    it('should respect custom number multiplier', () => {
      const customSettings: SmartPauseSettings = {
        ...defaultSettings,
        numberMultiplier: 2.0,
      };
      const duration = calculateDuration('123', 300, customSettings);
      expect(duration).toBe(400); // 200ms * 2.0
    });

    it('should respect custom paragraph end multiplier', () => {
      const customSettings: SmartPauseSettings = {
        ...defaultSettings,
        paragraphEndMultiplier: 3.0,
      };
      const duration = calculateDuration('word', 300, customSettings, true);
      expect(duration).toBe(600); // 200ms * 3.0
    });
  });

  describe('edge cases', () => {
    it('should handle empty string', () => {
      const duration = calculateDuration('', 300, defaultSettings);
      expect(duration).toBe(200); // Base duration, no multipliers
    });

    it('should handle very high WPM', () => {
      const duration = calculateDuration('word', 1200, defaultSettings);
      expect(duration).toBe(50); // 60000 / 1200
    });

    it('should handle very low WPM', () => {
      const duration = calculateDuration('word', 30, defaultSettings);
      expect(duration).toBe(2000); // 60000 / 30
    });

    it('should handle single punctuation character', () => {
      const duration = calculateDuration('.', 300, defaultSettings);
      expect(duration).toBe(500); // Sentence end multiplier
    });

    it('should handle single number', () => {
      const duration = calculateDuration('5', 300, defaultSettings);
      expect(duration).toBe(360); // Number multiplier
    });
  });
});
