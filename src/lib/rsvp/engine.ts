/**
 * RSVP Engine
 *
 * Main playback engine for Rapid Serial Visual Presentation.
 * Manages word display timing, warm-up ramping, smart pausing,
 * and playback control.
 */

import type {
  RSVPWord,
  SmartPauseSettings,
  WarmupSettings,
  RSVPEngineOptions,
  PlaybackState,
  RSVPProgress,
} from '@/types';

import {
  calculateWarmupWPM,
  isWarmupComplete,
  getWarmupProgress,
  getDefaultWarmupSettings,
} from './warmup';

/**
 * Default smart pause settings
 */
const DEFAULT_SMART_PAUSE_SETTINGS: SmartPauseSettings = {
  enabled: true,
  longWordMultiplier: 1.3,
  sentenceEndMultiplier: 2.0,
  paragraphEndMultiplier: 2.5,
  commaMultiplier: 1.3,
  semicolonMultiplier: 1.5,
  numberMultiplier: 1.2,
  capitalWordMultiplier: 1.1,
  minimumPause: 50,
  maximumPause: 2000,
};

/**
 * RSVP Engine class for managing playback
 */
export class RSVPEngine {
  private words: RSVPWord[];
  private currentIndex: number;
  private isPlaying: boolean;
  private targetWPM: number;
  private smartPauseSettings: SmartPauseSettings;
  private warmupSettings: WarmupSettings;
  private onWordChange: (word: RSVPWord, index: number) => void;
  private onComplete: () => void;
  private onStateChange?: (state: PlaybackState) => void;

  private playbackStartTime: number | null;
  private warmupStartTime: number | null;
  private timerId: ReturnType<typeof setTimeout> | null;
  private pausedElapsedTime: number;
  private state: PlaybackState;

  /**
   * Create a new RSVPEngine instance.
   *
   * @param options - Engine configuration options
   */
  constructor(options: RSVPEngineOptions) {
    this.words = options.words;
    this.currentIndex = options.startIndex ?? 0;
    this.targetWPM = options.targetWPM;
    this.smartPauseSettings = options.smartPauseSettings;
    this.warmupSettings = options.warmupSettings;
    this.onWordChange = options.onWordChange;
    this.onComplete = options.onComplete;
    this.onStateChange = options.onStateChange;

    this.isPlaying = false;
    this.playbackStartTime = null;
    this.warmupStartTime = null;
    this.timerId = null;
    this.pausedElapsedTime = 0;
    this.state = 'idle';
  }

  /**
   * Start or resume playback.
   */
  play(): void {
    if (this.isPlaying) {
      return;
    }

    if (this.words.length === 0) {
      return;
    }

    // If we're at the end, restart from beginning
    if (this.currentIndex >= this.words.length) {
      this.currentIndex = 0;
      this.pausedElapsedTime = 0;
    }

    this.isPlaying = true;
    this.setState('playing');

    // Set playback start time for warm-up calculation
    const now = Date.now();
    if (this.playbackStartTime === null) {
      this.playbackStartTime = now;
      this.warmupStartTime = now;
    } else if (this.pausedElapsedTime > 0) {
      // Adjust start time to account for paused time
      this.playbackStartTime = now - this.pausedElapsedTime;
      if (this.warmupStartTime !== null) {
        this.warmupStartTime = now - this.pausedElapsedTime;
      }
    }

    // Start the playback loop
    this.scheduleNextWord();
  }

  /**
   * Pause playback.
   */
  pause(): void {
    if (!this.isPlaying) {
      return;
    }

    this.isPlaying = false;
    this.setState('paused');

    // Store elapsed time for resumption
    if (this.playbackStartTime !== null) {
      this.pausedElapsedTime = Date.now() - this.playbackStartTime;
    }

    // Cancel pending timer
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  /**
   * Stop playback and reset to beginning.
   */
  stop(): void {
    this.isPlaying = false;
    this.setState('idle');

    // Cancel pending timer
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }

    // Reset state
    this.currentIndex = 0;
    this.playbackStartTime = null;
    this.warmupStartTime = null;
    this.pausedElapsedTime = 0;
  }

  /**
   * Jump to a specific word index.
   *
   * @param index - The word index to jump to
   */
  jumpTo(index: number): void {
    if (index < 0 || index >= this.words.length) {
      return;
    }

    const wasPlaying = this.isPlaying;

    // Pause if playing
    if (wasPlaying) {
      this.pause();
    }

    // Update current index
    this.currentIndex = index;

    // Notify of word change
    const word = this.words[this.currentIndex];
    if (word) {
      this.onWordChange(word, this.currentIndex);
    }

    // Resume if was playing
    if (wasPlaying) {
      this.play();
    }
  }

  /**
   * Set the target WPM.
   *
   * @param wpm - New target words per minute
   */
  setWPM(wpm: number): void {
    if (wpm < 1) {
      return;
    }
    this.targetWPM = wpm;
  }

  /**
   * Get the currently displayed word.
   *
   * @returns Current RSVPWord or null if none
   */
  getCurrentWord(): RSVPWord | null {
    if (this.currentIndex < 0 || this.currentIndex >= this.words.length) {
      return null;
    }
    return this.words[this.currentIndex];
  }

  /**
   * Get playback progress as 0-1.
   *
   * @returns Progress value from 0 to 1
   */
  getProgress(): number {
    if (this.words.length === 0) {
      return 0;
    }
    return this.currentIndex / this.words.length;
  }

  /**
   * Get detailed progress information.
   *
   * @returns RSVPProgress object with detailed progress info
   */
  getDetailedProgress(): RSVPProgress {
    const totalWords = this.words.length;
    const currentIndex = this.currentIndex;
    const percentage = totalWords > 0 ? (currentIndex / totalWords) * 100 : 0;

    // Calculate effective WPM considering warm-up
    const elapsedMs = this.getElapsedMs();
    const effectiveWPM = calculateWarmupWPM(
      this.targetWPM,
      elapsedMs,
      this.warmupSettings
    );

    // Estimate time remaining
    const remainingWords = totalWords - currentIndex;
    const msPerWord = 60000 / effectiveWPM;
    const estimatedTimeRemainingMs = remainingWords * msPerWord;

    return {
      currentIndex,
      totalWords,
      percentage,
      estimatedTimeRemainingMs,
      effectiveWPM,
    };
  }

  /**
   * Check if currently in warm-up phase.
   *
   * @returns True if still warming up
   */
  isInWarmup(): boolean {
    const elapsedMs = this.getElapsedMs();
    return !isWarmupComplete(elapsedMs, this.warmupSettings);
  }

  /**
   * Get warm-up progress as 0-1.
   *
   * @returns Warm-up progress value
   */
  getWarmupProgress(): number {
    const elapsedMs = this.getElapsedMs();
    return getWarmupProgress(elapsedMs, this.warmupSettings);
  }

  /**
   * Get current playback state.
   *
   * @returns Current PlaybackState
   */
  getState(): PlaybackState {
    return this.state;
  }

  /**
   * Update smart pause settings.
   *
   * @param settings - New smart pause settings
   */
  setSmartPauseSettings(settings: SmartPauseSettings): void {
    this.smartPauseSettings = settings;
  }

  /**
   * Update warm-up settings.
   *
   * @param settings - New warm-up settings
   */
  setWarmupSettings(settings: WarmupSettings): void {
    this.warmupSettings = settings;
  }

  /**
   * Get elapsed time since playback started.
   *
   * @returns Elapsed time in milliseconds
   */
  private getElapsedMs(): number {
    if (this.playbackStartTime === null) {
      return 0;
    }
    if (!this.isPlaying && this.pausedElapsedTime > 0) {
      return this.pausedElapsedTime;
    }
    return Date.now() - this.playbackStartTime;
  }

  /**
   * Calculate display duration for the current word.
   *
   * @param word - The word to calculate duration for
   * @returns Display duration in milliseconds
   */
  private calculateWordDuration(word: RSVPWord): number {
    // Get base duration from current WPM (considering warm-up)
    const elapsedMs = this.getElapsedMs();
    const currentWPM = calculateWarmupWPM(
      this.targetWPM,
      elapsedMs,
      this.warmupSettings
    );

    // Base duration in milliseconds
    let duration = 60000 / currentWPM;

    // Apply smart pause multipliers if enabled
    if (this.smartPauseSettings.enabled) {
      let multiplier = 1.0;

      // Long word adjustment
      if (word.length > 8) {
        multiplier *= this.smartPauseSettings.longWordMultiplier;
      }

      // Sentence end adjustment
      if (word.isSentenceEnd) {
        multiplier *= this.smartPauseSettings.sentenceEndMultiplier;
      }

      // Paragraph end adjustment
      if (word.isParagraphEnd) {
        multiplier *= this.smartPauseSettings.paragraphEndMultiplier;
      }

      // Punctuation adjustments
      if (word.hasPunctuation && word.punctuationType) {
        switch (word.punctuationType) {
          case 'comma':
            multiplier *= this.smartPauseSettings.commaMultiplier;
            break;
          case 'semicolon':
          case 'colon':
            multiplier *= this.smartPauseSettings.semicolonMultiplier;
            break;
          default:
            break;
        }
      }

      // Check for numbers in the word
      if (/\d/.test(word.text)) {
        multiplier *= this.smartPauseSettings.numberMultiplier;
      }

      // Check for capital letters mid-sentence (proper nouns, etc.)
      if (/[A-Z]/.test(word.text.slice(1))) {
        multiplier *= this.smartPauseSettings.capitalWordMultiplier;
      }

      duration *= multiplier;

      // Clamp to min/max pause values
      duration = Math.max(
        this.smartPauseSettings.minimumPause,
        Math.min(this.smartPauseSettings.maximumPause, duration)
      );
    }

    return Math.round(duration);
  }

  /**
   * Schedule the next word to be displayed.
   */
  private scheduleNextWord(): void {
    if (!this.isPlaying) {
      return;
    }

    if (this.currentIndex >= this.words.length) {
      // Playback complete
      this.isPlaying = false;
      this.setState('completed');
      this.onComplete();
      return;
    }

    const word = this.words[this.currentIndex];

    // Notify of current word
    this.onWordChange(word, this.currentIndex);

    // Calculate duration for this word
    const duration = this.calculateWordDuration(word);

    // Schedule next word
    this.timerId = setTimeout(() => {
      this.currentIndex++;
      this.scheduleNextWord();
    }, duration);
  }

  /**
   * Set the playback state and notify listener.
   *
   * @param newState - New state to set
   */
  private setState(newState: PlaybackState): void {
    this.state = newState;
    this.onStateChange?.(newState);
  }

  /**
   * Clean up resources.
   */
  destroy(): void {
    this.stop();
    this.words = [];
  }
}

/**
 * Create default smart pause settings.
 *
 * @returns Default SmartPauseSettings object
 */
export function getDefaultSmartPauseSettings(): SmartPauseSettings {
  return { ...DEFAULT_SMART_PAUSE_SETTINGS };
}

/**
 * Create a new RSVPEngine with default settings.
 *
 * @param words - Words to display
 * @param targetWPM - Target reading speed
 * @param onWordChange - Callback for word changes
 * @param onComplete - Callback for completion
 * @returns Configured RSVPEngine instance
 */
export function createRSVPEngine(
  words: RSVPWord[],
  targetWPM: number,
  onWordChange: (word: RSVPWord, index: number) => void,
  onComplete: () => void
): RSVPEngine {
  return new RSVPEngine({
    words,
    targetWPM,
    smartPauseSettings: getDefaultSmartPauseSettings(),
    warmupSettings: getDefaultWarmupSettings(),
    onWordChange,
    onComplete,
  });
}
