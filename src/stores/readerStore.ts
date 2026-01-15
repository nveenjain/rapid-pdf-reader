import { create } from 'zustand';
import { devtools, subscribeWithSelector } from 'zustand/middleware';
import type {
  PDFDocument,
  DocumentPage,
  RSVPWord,
  WarmupSettings,
  Sentence,
} from '@/types';

// ============================================================================
// Constants
// ============================================================================

/** Minimum allowed WPM */
export const MIN_WPM = 50;
/** Maximum allowed WPM */
export const MAX_WPM = 1500;
/** Default WPM step for adjustments */
export const WPM_STEP = 25;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Find the start of the current sentence by looking for sentence-ending punctuation
 * Reserved for future use with string-based word arrays
 */
function _findSentenceStart(words: string[], currentIndex: number): number {
  if (currentIndex <= 0) return 0;

  for (let i = currentIndex - 1; i >= 0; i--) {
    const word = words[i];
    if (/[.!?]$/.test(word)) {
      return i + 1;
    }
  }
  return 0;
}

/**
 * Find the start of the next sentence
 * Reserved for future use with string-based word arrays
 */
function _findNextSentenceStart(words: string[], currentIndex: number): number {
  for (let i = currentIndex; i < words.length; i++) {
    const word = words[i];
    if (/[.!?]$/.test(word) && i + 1 < words.length) {
      return i + 1;
    }
  }
  return words.length - 1;
}

/**
 * Find sentence start from RSVPWord array
 */
function findRSVPSentenceStart(words: RSVPWord[], currentIndex: number): number {
  if (currentIndex <= 0) return 0;
  for (let i = currentIndex - 1; i >= 0; i--) {
    if (words[i].isSentenceEnd) {
      return i + 1;
    }
  }
  return 0;
}

/**
 * Find next sentence start from RSVPWord array
 */
function findRSVPNextSentenceStart(words: RSVPWord[], currentIndex: number): number {
  for (let i = currentIndex; i < words.length; i++) {
    if (words[i].isSentenceEnd && i + 1 < words.length) {
      return i + 1;
    }
  }
  return words.length - 1;
}

/**
 * Calculate the interval for word display based on WPM
 */
function calculateInterval(wpm: number): number {
  return Math.round(60000 / wpm);
}

// ============================================================================
// Types
// ============================================================================

export interface ReaderState {
  // Playback state
  isPlaying: boolean;
  currentWordIndex: number;
  currentWPM: number;
  targetWPM: number;

  // Warmup state
  isWarmingUp: boolean;
  warmupProgress: number;
  warmupStartTime: number | null;
  warmupSettings: WarmupSettings | null;

  // Focus mode
  isFocusMode: boolean;

  // Document state
  currentDocument: PDFDocument | null;
  extractedPages: DocumentPage[];
  rsvpWords: RSVPWord[];
  sentences: Sentence[];

  // Computed navigation indices
  currentSentenceIndex: number;
  currentParagraphIndex: number;
  currentPageIndex: number;

  // Session tracking
  wordsReadInSession: number;
  sessionStartTime: number | null;

  // Internal playback interval reference
  _playbackInterval: ReturnType<typeof setInterval> | null;
}

export interface ReaderActions {
  // Playback controls
  play: () => void;
  pause: () => void;
  togglePlayPause: () => void;
  stop: () => void;

  // Speed control
  setWPM: (wpm: number) => void;
  adjustWPM: (delta: number) => void;
  increaseSpeed: () => void;
  decreaseSpeed: () => void;

  // Navigation
  jumpToWord: (index: number) => void;
  jumpToSentence: (sentenceIndex: number) => void;
  jumpToPage: (pageIndex: number) => void;
  nextWord: () => void;
  previousWord: () => void;
  nextSentence: () => void;
  previousSentence: () => void;
  rewind: (wordCount?: number) => void;
  forward: (wordCount?: number) => void;

  // Document management
  setDocument: (doc: PDFDocument, pages: DocumentPage[]) => void;
  setRSVPWords: (words: RSVPWord[]) => void;
  setSentences: (sentences: Sentence[]) => void;
  clearDocument: () => void;

  // Focus mode
  enterFocusMode: () => void;
  exitFocusMode: () => void;
  toggleFocusMode: () => void;

  // Warmup
  startWarmup: (settings: WarmupSettings) => void;
  updateWarmupProgress: () => void;
  endWarmup: () => void;

  // Session
  startSession: () => void;
  endSession: () => void;

  // Internal
  _tick: () => void;
  _updateIndices: () => void;
  _restartPlaybackInterval: () => void;
}

export type ReaderStore = ReaderState & ReaderActions;

// ============================================================================
// Initial State
// ============================================================================

const initialState: ReaderState = {
  isPlaying: false,
  currentWordIndex: 0,
  currentWPM: 300,
  targetWPM: 300,
  isWarmingUp: false,
  warmupProgress: 0,
  warmupStartTime: null,
  warmupSettings: null,
  isFocusMode: false,
  currentDocument: null,
  extractedPages: [],
  rsvpWords: [],
  sentences: [],
  currentSentenceIndex: 0,
  currentParagraphIndex: 0,
  currentPageIndex: 0,
  wordsReadInSession: 0,
  sessionStartTime: null,
  _playbackInterval: null,
};

// ============================================================================
// Store
// ============================================================================

export const useReaderStore = create<ReaderStore>()(
  devtools(
    subscribeWithSelector((set, get) => ({
      ...initialState,

      // ========================================
      // Playback Controls
      // ========================================

      play: () => {
        const state = get();
        if (state.isPlaying || state.rsvpWords.length === 0) return;

        // Start session if not already started
        if (!state.sessionStartTime) {
          get().startSession();
        }

        // Calculate interval based on current WPM
        const intervalMs = calculateInterval(state.currentWPM);

        const interval = setInterval(() => {
          get()._tick();
        }, intervalMs);

        set({ isPlaying: true, _playbackInterval: interval });
      },

      pause: () => {
        const state = get();
        if (state._playbackInterval) {
          clearInterval(state._playbackInterval);
        }
        set({ isPlaying: false, _playbackInterval: null });
      },

      togglePlayPause: () => {
        const state = get();
        if (state.isPlaying) {
          state.pause();
        } else {
          state.play();
        }
      },

      stop: () => {
        const state = get();
        if (state._playbackInterval) {
          clearInterval(state._playbackInterval);
        }

        // End the session
        if (state.sessionStartTime) {
          get().endSession();
        }

        set({
          isPlaying: false,
          _playbackInterval: null,
          currentWordIndex: 0,
          isWarmingUp: false,
          warmupProgress: 0,
          warmupStartTime: null,
          warmupSettings: null,
          currentWPM: state.targetWPM,
          wordsReadInSession: 0,
          sessionStartTime: null,
        });
        get()._updateIndices();
      },

      // ========================================
      // Speed Control
      // ========================================

      setWPM: (wpm: number) => {
        const clampedWPM = Math.max(MIN_WPM, Math.min(MAX_WPM, wpm));
        set({ currentWPM: clampedWPM, targetWPM: clampedWPM });

        // Restart interval if playing
        const state = get();
        if (state.isPlaying) {
          get()._restartPlaybackInterval();
        }
      },

      adjustWPM: (delta: number) => {
        const state = get();
        get().setWPM(state.currentWPM + delta);
      },

      increaseSpeed: () => {
        get().adjustWPM(WPM_STEP);
      },

      decreaseSpeed: () => {
        get().adjustWPM(-WPM_STEP);
      },

      // ========================================
      // Navigation
      // ========================================

      jumpToWord: (index: number) => {
        const state = get();
        const maxIndex = Math.max(0, state.rsvpWords.length - 1);
        const clampedIndex = Math.max(0, Math.min(maxIndex, index));
        set({ currentWordIndex: clampedIndex });
        get()._updateIndices();
      },

      jumpToSentence: (sentenceIndex: number) => {
        const state = get();
        const { rsvpWords } = state;

        if (rsvpWords.length === 0) return;

        // Find the first word with the given sentence index
        const wordIndex = rsvpWords.findIndex(
          (w) => w.originalWord?.sentenceIndex === sentenceIndex
        );
        if (wordIndex !== -1) {
          set({ currentWordIndex: wordIndex });
          get()._updateIndices();
        }
      },

      jumpToPage: (pageIndex: number) => {
        const state = get();
        const { rsvpWords } = state;

        if (rsvpWords.length === 0) return;

        // Find the first word on the given page (1-indexed)
        const wordIndex = rsvpWords.findIndex(
          (w) => w.originalWord?.pageNumber === pageIndex || w.sourcePosition?.pageNumber === pageIndex
        );
        if (wordIndex !== -1) {
          set({ currentWordIndex: wordIndex });
          get()._updateIndices();
        }
      },

      nextWord: () => {
        const state = get();
        if (state.currentWordIndex < state.rsvpWords.length - 1) {
          set({
            currentWordIndex: state.currentWordIndex + 1,
            wordsReadInSession: state.wordsReadInSession + 1,
          });
          get()._updateIndices();
        }
      },

      previousWord: () => {
        const state = get();
        if (state.currentWordIndex > 0) {
          set({ currentWordIndex: state.currentWordIndex - 1 });
          get()._updateIndices();
        }
      },

      nextSentence: () => {
        const state = get();
        const { rsvpWords, currentWordIndex } = state;

        if (rsvpWords.length === 0) return;

        const nextStart = findRSVPNextSentenceStart(rsvpWords, currentWordIndex);
        set({ currentWordIndex: nextStart });
        get()._updateIndices();
      },

      previousSentence: () => {
        const state = get();
        const { rsvpWords, currentWordIndex } = state;

        if (rsvpWords.length === 0) return;

        // Find the start of current sentence
        const currentSentenceStart = findRSVPSentenceStart(rsvpWords, currentWordIndex);

        // If we're at the start, go to previous sentence start
        let newIndex: number;
        if (currentWordIndex === currentSentenceStart && currentSentenceStart > 0) {
          newIndex = findRSVPSentenceStart(rsvpWords, currentSentenceStart - 1);
        } else {
          newIndex = currentSentenceStart;
        }

        set({ currentWordIndex: newIndex });
        get()._updateIndices();
      },

      rewind: (wordCount: number = 10) => {
        const state = get();
        const newIndex = Math.max(0, state.currentWordIndex - wordCount);
        set({ currentWordIndex: newIndex });
        get()._updateIndices();
      },

      forward: (wordCount: number = 10) => {
        const state = get();
        const newIndex = Math.min(
          state.rsvpWords.length - 1,
          state.currentWordIndex + wordCount
        );
        set({ currentWordIndex: newIndex });
        get()._updateIndices();
      },

      // ========================================
      // Document Management
      // ========================================

      setDocument: (doc: PDFDocument, pages: DocumentPage[]) => {
        const state = get();

        // Stop any ongoing playback
        if (state._playbackInterval) {
          clearInterval(state._playbackInterval);
        }

        set({
          currentDocument: doc,
          extractedPages: pages,
          rsvpWords: [],
          sentences: [],
          currentWordIndex: 0,
          isPlaying: false,
          _playbackInterval: null,
          currentSentenceIndex: 0,
          currentParagraphIndex: 0,
          currentPageIndex: 1,
          wordsReadInSession: 0,
          sessionStartTime: null,
          isWarmingUp: false,
          warmupProgress: 0,
          warmupStartTime: null,
          warmupSettings: null,
        });
      },

      setRSVPWords: (words: RSVPWord[]) => {
        set({ rsvpWords: words });
        get()._updateIndices();
      },

      setSentences: (sentences: Sentence[]) => {
        set({ sentences });
      },

      clearDocument: () => {
        const state = get();

        // Stop any ongoing playback
        if (state._playbackInterval) {
          clearInterval(state._playbackInterval);
        }

        set({
          ...initialState,
          currentWPM: state.targetWPM,
          targetWPM: state.targetWPM,
        });
      },

      // ========================================
      // Focus Mode
      // ========================================

      enterFocusMode: () => {
        set({ isFocusMode: true });
      },

      exitFocusMode: () => {
        set({ isFocusMode: false });
      },

      toggleFocusMode: () => {
        const state = get();
        set({ isFocusMode: !state.isFocusMode });
      },

      // ========================================
      // Warmup
      // ========================================

      startWarmup: (settings: WarmupSettings) => {
        if (!settings.enabled) return;

        const state = get();
        // Calculate starting WPM from ratio
        const startWPM = Math.round(state.targetWPM * settings.startingWPMRatio);

        set({
          isWarmingUp: true,
          warmupProgress: 0,
          warmupStartTime: Date.now(),
          warmupSettings: settings,
          currentWPM: startWPM,
        });
      },

      updateWarmupProgress: () => {
        const state = get();
        if (!state.isWarmingUp || !state.warmupSettings || !state.warmupStartTime) {
          return;
        }

        const { warmupSettings, warmupStartTime, targetWPM } = state;
        const elapsed = Date.now() - warmupStartTime;

        if (elapsed >= warmupSettings.durationMs) {
          get().endWarmup();
          return;
        }

        // Calculate progress (0-1) based on time
        const progress = elapsed / warmupSettings.durationMs;

        // Apply easing function
        let easedProgress: number;
        switch (warmupSettings.curve) {
          case 'easeIn':
            easedProgress = progress * progress;
            break;
          case 'easeOut':
            easedProgress = 1 - Math.pow(1 - progress, 2);
            break;
          case 'easeInOut':
            easedProgress =
              progress < 0.5
                ? 2 * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 2) / 2;
            break;
          case 'linear':
          default:
            easedProgress = progress;
        }

        // Calculate current WPM based on eased progress
        const startWPM = Math.round(targetWPM * warmupSettings.startingWPMRatio);
        const currentWPM = Math.round(startWPM + (targetWPM - startWPM) * easedProgress);

        set({
          warmupProgress: progress * 100,
          currentWPM,
        });

        // Restart interval with new WPM if playing
        if (state.isPlaying) {
          get()._restartPlaybackInterval();
        }
      },

      endWarmup: () => {
        const state = get();
        set({
          isWarmingUp: false,
          warmupProgress: 100,
          warmupStartTime: null,
          warmupSettings: null,
          currentWPM: state.targetWPM,
        });

        // Restart interval with target WPM if playing
        if (state.isPlaying) {
          get()._restartPlaybackInterval();
        }
      },

      // ========================================
      // Session
      // ========================================

      startSession: () => {
        set({
          sessionStartTime: Date.now(),
          wordsReadInSession: 0,
        });
      },

      endSession: () => {
        set({
          sessionStartTime: null,
        });
      },

      // ========================================
      // Internal Methods
      // ========================================

      _tick: () => {
        const state = get();
        const { rsvpWords, currentWordIndex, isPlaying, isWarmingUp } = state;

        if (!isPlaying || rsvpWords.length === 0) return;

        // Check if we've reached the end
        if (currentWordIndex >= rsvpWords.length - 1) {
          state.pause();
          return;
        }

        // Update warmup if active
        if (isWarmingUp) {
          get().updateWarmupProgress();
        }

        // Move to next word
        set({
          currentWordIndex: currentWordIndex + 1,
          wordsReadInSession: state.wordsReadInSession + 1,
        });
        get()._updateIndices();
      },

      _updateIndices: () => {
        const state = get();
        const { rsvpWords, currentWordIndex } = state;

        if (rsvpWords.length === 0 || currentWordIndex >= rsvpWords.length) {
          set({
            currentSentenceIndex: 0,
            currentParagraphIndex: 0,
            currentPageIndex: 1,
          });
          return;
        }

        const currentWord = rsvpWords[currentWordIndex];
        if (currentWord && currentWord.originalWord) {
          set({
            currentSentenceIndex: currentWord.originalWord.sentenceIndex,
            currentParagraphIndex: currentWord.originalWord.paragraphIndex,
            currentPageIndex: currentWord.originalWord.pageNumber,
          });
        }
      },

      _restartPlaybackInterval: () => {
        const state = get();

        if (state._playbackInterval) {
          clearInterval(state._playbackInterval);
        }

        if (!state.isPlaying) return;

        const intervalMs = calculateInterval(state.currentWPM);
        const interval = setInterval(() => {
          get()._tick();
        }, intervalMs);

        set({ _playbackInterval: interval });
      },
    })),
    { name: 'reader-store' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

/**
 * Get the current word being displayed
 */
export const selectCurrentWord = (state: ReaderStore): RSVPWord | null =>
  state.rsvpWords[state.currentWordIndex] ?? null;

/**
 * Get reading progress as a percentage (0-100)
 */
export const selectProgress = (state: ReaderStore): number => {
  if (state.rsvpWords.length === 0) return 0;
  if (state.rsvpWords.length === 1) return 100;
  return (state.currentWordIndex / (state.rsvpWords.length - 1)) * 100;
};

/**
 * Get estimated time remaining in seconds
 */
export const selectTimeRemaining = (state: ReaderStore): number => {
  const wordsRemaining = state.rsvpWords.length - state.currentWordIndex;
  return state.currentWPM > 0 ? (wordsRemaining / state.currentWPM) * 60 : 0;
};

/**
 * Get context words around the current word
 */
export const selectContextWords = (
  state: ReaderStore,
  contextSize: number
): { before: RSVPWord[]; after: RSVPWord[] } => {
  const { rsvpWords, currentWordIndex } = state;
  const startIndex = Math.max(0, currentWordIndex - contextSize);
  const endIndex = Math.min(rsvpWords.length, currentWordIndex + contextSize + 1);

  return {
    before: rsvpWords.slice(startIndex, currentWordIndex),
    after: rsvpWords.slice(currentWordIndex + 1, endIndex),
  };
};

/**
 * Get the current sentence being read
 */
export const selectCurrentSentence = (state: ReaderStore): Sentence | null => {
  const { sentences, currentSentenceIndex } = state;
  return sentences[currentSentenceIndex] ?? null;
};

/**
 * Check if document is loaded and ready for reading
 */
export const selectIsReady = (state: ReaderStore): boolean =>
  state.currentDocument !== null && state.rsvpWords.length > 0;

/**
 * Get session duration in seconds
 */
export const selectSessionDuration = (state: ReaderStore): number => {
  if (!state.sessionStartTime) return 0;
  return Math.floor((Date.now() - state.sessionStartTime) / 1000);
};

/**
 * Get words per minute based on session performance
 */
export const selectSessionWPM = (state: ReaderStore): number => {
  const duration = selectSessionDuration(state);
  if (duration === 0) return 0;
  return Math.round((state.wordsReadInSession / duration) * 60);
};
