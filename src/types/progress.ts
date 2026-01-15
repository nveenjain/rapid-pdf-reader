/**
 * Progress Types
 * Types for tracking reading progress and sessions
 */

/**
 * Reading progress for a specific document
 */
export interface ReadingProgress {
  /** Document ID this progress belongs to */
  documentId: string;
  /** Document hash for verification */
  documentHash: string;
  /** Current word index (last read position) */
  currentWordIndex: number;
  /** Current page number */
  currentPage: number;
  /** Total words in the document */
  totalWords: number;
  /** Total pages in the document */
  totalPages: number;
  /** Progress percentage (0-100) */
  percentComplete: number;
  /** Timestamp of first reading */
  startedAt: Date;
  /** Timestamp of last reading activity */
  lastReadAt: Date;
  /** Whether document has been completed */
  isComplete: boolean;
  /** Timestamp when document was completed (if applicable) */
  completedAt?: Date;
  /** Total time spent reading this document (in seconds) */
  totalReadingTime: number;
  /** Number of reading sessions */
  sessionCount: number;
  /** Average WPM for this document */
  averageWPM: number;
  /** Bookmarked positions */
  bookmarks: Bookmark[];
}

/**
 * A bookmarked position in a document
 */
export interface Bookmark {
  /** Unique bookmark ID */
  id: string;
  /** Word index of the bookmark */
  wordIndex: number;
  /** Page number of the bookmark */
  pageNumber: number;
  /** User-provided label (optional) */
  label?: string;
  /** Timestamp when bookmark was created */
  createdAt: Date;
  /** Sentence text at bookmark location for context */
  contextText: string;
}

/**
 * A single reading session
 */
export interface ReadingSession {
  /** Unique session ID */
  id: string;
  /** Document ID being read */
  documentId: string;
  /** Document hash for verification */
  documentHash: string;
  /** Timestamp when session started */
  startedAt: Date;
  /** Timestamp when session ended */
  endedAt?: Date;
  /** Duration of session in seconds */
  duration: number;
  /** Word index at session start */
  startWordIndex: number;
  /** Word index at session end */
  endWordIndex: number;
  /** Number of words read in this session */
  wordsRead: number;
  /** Average WPM during session */
  averageWPM: number;
  /** Maximum WPM reached during session */
  maxWPM: number;
  /** Minimum WPM during session */
  minWPM: number;
  /** Number of pauses during session */
  pauseCount: number;
  /** Total pause time in seconds */
  totalPauseTime: number;
  /** Number of rewinds/backward navigations */
  rewindCount: number;
  /** Speed adjustments made during session */
  speedAdjustments: SpeedAdjustment[];
}

/**
 * Record of a speed adjustment during a session
 */
export interface SpeedAdjustment {
  /** Timestamp of the adjustment */
  timestamp: Date;
  /** Word index when adjustment was made */
  wordIndex: number;
  /** WPM before adjustment */
  fromWPM: number;
  /** WPM after adjustment */
  toWPM: number;
}

/**
 * Summary of reading sessions for a document
 */
export interface SessionSummary {
  /** Total number of sessions */
  totalSessions: number;
  /** Total reading time across all sessions (seconds) */
  totalTime: number;
  /** Average session duration (seconds) */
  averageSessionDuration: number;
  /** Longest session duration (seconds) */
  longestSession: number;
  /** Average WPM across all sessions */
  averageWPM: number;
  /** Overall max WPM reached */
  maxWPM: number;
  /** First session date */
  firstSession: Date;
  /** Most recent session date */
  lastSession: Date;
}

/**
 * Progress state for state management
 */
export interface ProgressState {
  /** Map of document ID to reading progress */
  documents: Record<string, ReadingProgress>;
  /** Currently active session (if any) */
  activeSession: ReadingSession | null;
  /** Recent sessions (last 10) */
  recentSessions: ReadingSession[];
}

/**
 * Progress action types
 */
export type ProgressAction =
  | { type: 'START_SESSION'; documentId: string; documentHash: string; wordIndex: number }
  | { type: 'END_SESSION' }
  | { type: 'UPDATE_POSITION'; wordIndex: number; pageNumber: number }
  | { type: 'PAUSE_SESSION' }
  | { type: 'RESUME_SESSION' }
  | { type: 'RECORD_SPEED_CHANGE'; fromWPM: number; toWPM: number }
  | { type: 'ADD_BOOKMARK'; bookmark: Omit<Bookmark, 'id' | 'createdAt'> }
  | { type: 'REMOVE_BOOKMARK'; bookmarkId: string }
  | { type: 'MARK_COMPLETE'; documentId: string }
  | { type: 'RESET_PROGRESS'; documentId: string }
  | { type: 'IMPORT_PROGRESS'; progress: Record<string, ReadingProgress> }
  | { type: 'CLEAR_ALL_PROGRESS' };

/**
 * Progress export format
 */
export interface ProgressExport {
  /** Export format version */
  version: number;
  /** Timestamp of export */
  exportedAt: Date;
  /** All document progress */
  progress: Record<string, ReadingProgress>;
  /** Session history */
  sessions: ReadingSession[];
}

/**
 * Position in a document
 */
export interface DocumentPosition {
  /** Word index */
  wordIndex: number;
  /** Page number */
  pageNumber: number;
  /** Sentence index */
  sentenceIndex: number;
  /** Paragraph index */
  paragraphIndex: number;
}

/**
 * Navigation history entry
 */
export interface NavigationEntry {
  /** Position navigated to */
  position: DocumentPosition;
  /** Timestamp of navigation */
  timestamp: Date;
  /** Type of navigation */
  type: NavigationType;
}

/**
 * Types of navigation actions
 */
export type NavigationType =
  | 'play'
  | 'jump'
  | 'bookmark'
  | 'search'
  | 'rewind'
  | 'forward'
  | 'page-jump';
