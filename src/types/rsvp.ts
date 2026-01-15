/**
 * RSVP (Rapid Serial Visual Presentation) Types
 * Types for RSVP reading mode, word display, and timing control
 */

import { ExtractedWord, Sentence } from './document';

/**
 * Represents a word prepared for RSVP display
 */
export interface RSVPWord {
  /** The word text to display */
  text: string;
  /** Global index in the document word array */
  index: number;
  /** Reference to the original extracted word */
  originalWord?: ExtractedWord;
  /** Calculated display duration in milliseconds */
  displayDuration: number;
  /** Position of the Optimal Recognition Point (ORP) character */
  orpIndex: number;
  /** Characters before the ORP */
  prefix: string;
  /** The ORP character (highlighted) */
  orp: string;
  /** Characters after the ORP */
  suffix: string;
  /** Whether this word ends a sentence */
  isSentenceEnd: boolean;
  /** Whether this word ends a paragraph */
  isParagraphEnd: boolean;
  /** Whether this word contains punctuation requiring a pause */
  hasPunctuation: boolean;
  /** The punctuation type if present */
  punctuationType?: PunctuationType;
  /** The length of the word */
  length: number;
  /** Optional: original position in source text */
  sourcePosition?: {
    pageNumber: number;
    lineNumber: number;
  };
}

/**
 * Types of punctuation that affect reading timing
 */
export type PunctuationType =
  | 'period'
  | 'comma'
  | 'semicolon'
  | 'colon'
  | 'question'
  | 'exclamation'
  | 'ellipsis'
  | 'dash'
  | 'parenthesis'
  | 'quote';

/**
 * Current state of the RSVP reader
 */
export interface RSVPState {
  /** Whether RSVP is currently playing */
  isPlaying: boolean;
  /** Whether reading has been paused by user */
  isPaused: boolean;
  /** Current word being displayed */
  currentWord: RSVPWord | null;
  /** Index of the current word in the document */
  currentWordIndex: number;
  /** Current reading speed in WPM */
  currentWPM: number;
  /** Target WPM (may differ from current during warmup) */
  targetWPM: number;
  /** Current sentence being read */
  currentSentence: Sentence | null;
  /** Progress through the document (0-1) */
  progress: number;
  /** Estimated time remaining in seconds */
  estimatedTimeRemaining: number;
  /** Words read in current session */
  wordsReadInSession: number;
  /** Whether currently in warmup phase */
  isWarmingUp: boolean;
  /** Current warmup progress (0-1) if warming up */
  warmupProgress: number;
}

/**
 * Settings for smart pause functionality
 */
export interface SmartPauseSettings {
  /** Whether smart pause is enabled */
  enabled: boolean;
  /** Extra pause multiplier for long words (> 8 chars) */
  longWordMultiplier: number;
  /** Extra pause multiplier for sentence endings */
  sentenceEndMultiplier: number;
  /** Extra pause multiplier for paragraph endings */
  paragraphEndMultiplier: number;
  /** Extra pause multiplier for comma */
  commaMultiplier: number;
  /** Extra pause multiplier for semicolon/colon */
  semicolonMultiplier: number;
  /** Extra pause multiplier for numbers */
  numberMultiplier: number;
  /** Extra pause for words with capital letters mid-sentence */
  capitalWordMultiplier: number;
  /** Minimum pause duration in milliseconds */
  minimumPause: number;
  /** Maximum pause duration in milliseconds */
  maximumPause: number;
}

/**
 * Settings for warmup mode
 */
export interface WarmupSettings {
  /** Whether warmup is enabled */
  enabled: boolean;
  /** Duration of warm-up period in milliseconds */
  durationMs: number;
  /** Starting WPM as a ratio of target (e.g., 0.3 = 30% of target WPM) */
  startingWPMRatio: number;
  /** Easing curve for the warm-up ramp */
  curve: WarmupEasing;
}

/**
 * Available easing functions for warmup
 */
export type WarmupEasing = 'linear' | 'easeIn' | 'easeOut' | 'easeInOut';

/**
 * RSVP playback control actions
 */
export type RSVPAction =
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'STOP' }
  | { type: 'TOGGLE_PLAY' }
  | { type: 'SET_SPEED'; wpm: number }
  | { type: 'INCREASE_SPEED'; delta: number }
  | { type: 'DECREASE_SPEED'; delta: number }
  | { type: 'JUMP_TO_WORD'; index: number }
  | { type: 'JUMP_TO_SENTENCE'; index: number }
  | { type: 'JUMP_TO_PAGE'; pageNumber: number }
  | { type: 'NEXT_WORD' }
  | { type: 'PREV_WORD' }
  | { type: 'NEXT_SENTENCE' }
  | { type: 'PREV_SENTENCE' }
  | { type: 'REWIND_WORDS'; count: number }
  | { type: 'FORWARD_WORDS'; count: number };

/**
 * Configuration for word timing calculations
 */
export interface TimingConfig {
  /** Base WPM for timing calculations */
  baseWPM: number;
  /** Smart pause settings */
  smartPause: SmartPauseSettings;
  /** Warmup settings */
  warmup: WarmupSettings;
}

/**
 * Result of timing calculation for a word
 */
export interface WordTiming {
  /** Calculated duration in milliseconds */
  duration: number;
  /** Breakdown of timing factors */
  factors: {
    baseDuration: number;
    lengthAdjustment: number;
    punctuationAdjustment: number;
    warmupAdjustment: number;
  };
}

/**
 * RSVP display mode options
 */
export type RSVPDisplayMode = 'standard' | 'spritz' | 'bionic';

/**
 * Word chunking mode for RSVP
 */
export type ChunkingMode = 'word' | 'phrase' | 'adaptive';

/**
 * RSVP chunk for phrase-based reading
 */
export interface RSVPChunk {
  /** Words in this chunk */
  words: RSVPWord[];
  /** Combined text of all words */
  text: string;
  /** Total display duration for the chunk */
  displayDuration: number;
  /** Start index in the document */
  startIndex: number;
  /** End index in the document */
  endIndex: number;
}

/**
 * RSVP playback state
 */
export type PlaybackState = 'idle' | 'playing' | 'paused' | 'completed';

/**
 * Options for initializing the RSVP engine
 */
export interface RSVPEngineOptions {
  /** Array of processed words to display */
  words: RSVPWord[];
  /** Target words per minute */
  targetWPM: number;
  /** Smart pause configuration */
  smartPauseSettings: SmartPauseSettings;
  /** Warm-up configuration */
  warmupSettings: WarmupSettings;
  /** Callback when the current word changes */
  onWordChange: (word: RSVPWord, index: number) => void;
  /** Callback when playback completes */
  onComplete: () => void;
  /** Optional callback for state changes */
  onStateChange?: (state: PlaybackState) => void;
  /** Optional starting index */
  startIndex?: number;
}

/**
 * Progress information for the RSVP reader
 */
export interface RSVPProgress {
  /** Current word index */
  currentIndex: number;
  /** Total number of words */
  totalWords: number;
  /** Progress as a percentage (0-100) */
  percentage: number;
  /** Estimated time remaining in milliseconds */
  estimatedTimeRemainingMs: number;
  /** Current effective WPM (accounting for warm-up and smart pause) */
  effectiveWPM: number;
}
