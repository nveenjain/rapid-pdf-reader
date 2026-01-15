import { SmartPauseSettings } from '@/types';

/**
 * Default smart pause settings matching the spec
 */
export function getDefaultSmartPauseSettings(): SmartPauseSettings {
  return {
    enabled: true,
    sentenceEndMultiplier: 2.5,
    paragraphEndMultiplier: 2.5,
    commaMultiplier: 1.5,
    semicolonMultiplier: 1.5,
    longWordMultiplier: 1.4,
    numberMultiplier: 1.8,
    capitalWordMultiplier: 1.0,
    minimumPause: 50,
    maximumPause: 1000,
  };
}

/** Default threshold for long words (characters) */
const DEFAULT_LONG_WORD_THRESHOLD = 10;

/**
 * Get the punctuation type at end of word
 * Checks the last character of the word for punctuation
 */
export function getPunctuationType(word: string): 'sentence' | 'clause' | 'number' | 'none' {
  if (!word || word.length === 0) {
    return 'none';
  }

  // Check if the word contains a number anywhere
  if (/\d/.test(word)) {
    return 'number';
  }

  // Get the last character to check for punctuation
  const lastChar = word[word.length - 1];

  // Sentence-ending punctuation
  if (lastChar === '.' || lastChar === '!' || lastChar === '?') {
    return 'sentence';
  }

  // Clause punctuation
  if (lastChar === ',' || lastChar === ';' || lastChar === ':') {
    return 'clause';
  }

  return 'none';
}

/**
 * Check if word is considered "long" based on threshold
 * Only counts alphanumeric characters (strips punctuation)
 */
export function isLongWord(word: string, threshold: number): boolean {
  if (!word) {
    return false;
  }

  // Strip punctuation and count only alphanumeric characters
  const cleanWord = word.replace(/[^a-zA-Z0-9]/g, '');
  return cleanWord.length > threshold;
}

/**
 * Calculate display duration for a word based on WPM and smart pause rules.
 *
 * Base formula: 60000 / WPM = milliseconds per word
 *
 * Multipliers:
 * - Period/!/? : 2.5x
 * - Comma/;/:  : 1.5x
 * - Long words (>10 chars): 1.4x
 * - Numbers: 1.8x
 * - Paragraph break: 2.5x
 *
 * When multiple multipliers apply, uses the maximum (not multiplication)
 */
export function calculateDuration(
  word: string,
  baseWPM: number,
  settings: SmartPauseSettings,
  isParagraphEnd?: boolean
): number {
  // Calculate base duration from WPM
  // 60000ms = 1 minute, divided by words per minute
  const baseDuration = 60000 / baseWPM;

  // If smart pause is disabled, return base duration
  if (!settings.enabled) {
    return baseDuration;
  }

  // Collect all applicable multipliers
  const multipliers: number[] = [1.0]; // Start with base multiplier

  // Check for paragraph end
  if (isParagraphEnd) {
    multipliers.push(settings.paragraphEndMultiplier);
  }

  // Check punctuation type
  const punctuationType = getPunctuationType(word);
  switch (punctuationType) {
    case 'sentence':
      multipliers.push(settings.sentenceEndMultiplier);
      break;
    case 'clause':
      multipliers.push(settings.commaMultiplier);
      break;
    case 'number':
      multipliers.push(settings.numberMultiplier);
      break;
  }

  // Check for long words
  if (isLongWord(word, DEFAULT_LONG_WORD_THRESHOLD)) {
    multipliers.push(settings.longWordMultiplier);
  }

  // Use the maximum multiplier (not multiplication of all)
  const maxMultiplier = Math.max(...multipliers);

  return baseDuration * maxMultiplier;
}
