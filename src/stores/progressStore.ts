'use client';

import { create } from 'zustand';
import { devtools, persist, createJSONStorage } from 'zustand/middleware';
import type {
  ReadingProgress,
  ReadingSession,
  Bookmark,
  SpeedAdjustment,
  SessionSummary,
  DocumentPosition,
} from '@/types/progress';

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generate a unique ID
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Calculate progress percentage
 */
function calculateProgress(current: number, total: number): number {
  if (total === 0) return 0;
  return Math.min(100, Math.round((current / total) * 100));
}

// ============================================================================
// Types
// ============================================================================

export interface ProgressStoreState {
  // State
  documents: Record<string, ReadingProgress>;
  activeSession: ReadingSession | null;
  recentSessions: ReadingSession[];
  maxRecentSessions: number;
}

export interface ProgressStoreActions {
  // Session management
  startSession: (
    documentId: string,
    documentHash: string,
    wordIndex: number
  ) => string;
  endSession: () => ReadingSession | null;
  pauseSession: () => void;
  resumeSession: () => void;

  // Position updates
  updatePosition: (wordIndex: number, pageNumber: number) => void;
  jumpToPosition: (position: DocumentPosition) => void;
  recordSpeedChange: (fromWPM: number, toWPM: number) => void;

  // Progress management
  getProgress: (documentHash: string) => ReadingProgress | null;
  initializeProgress: (
    documentId: string,
    documentHash: string,
    totalWords: number,
    totalPages: number
  ) => void;
  markComplete: (documentId: string) => void;
  resetProgress: (documentId: string) => void;
  deleteProgress: (documentHash: string) => void;

  // Bookmarks
  addBookmark: (documentHash: string, bookmark: Omit<Bookmark, 'id' | 'createdAt'>) => string;
  removeBookmark: (documentHash: string, bookmarkId: string) => void;
  updateBookmarkLabel: (documentHash: string, bookmarkId: string, label: string) => void;
  getBookmarks: (documentHash: string) => Bookmark[];

  // Session queries
  getSessionSummary: (documentHash: string) => SessionSummary | null;
  getRecentSessions: (limit?: number) => ReadingSession[];
  getDocumentSessions: (documentHash: string) => ReadingSession[];

  // Bulk operations
  importProgress: (progress: Record<string, ReadingProgress>) => void;
  exportProgress: () => Record<string, ReadingProgress>;
  clearAllProgress: () => void;
  clearOldSessions: (daysOld: number) => void;
}

export type ProgressStore = ProgressStoreState & ProgressStoreActions;

// ============================================================================
// Initial State
// ============================================================================

const initialState: ProgressStoreState = {
  documents: {},
  activeSession: null,
  recentSessions: [],
  maxRecentSessions: 100,
};

// ============================================================================
// Store
// ============================================================================

export const useProgressStore = create<ProgressStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        // ========================================
        // Session Management
        // ========================================

        startSession: (documentId, documentHash, wordIndex) => {
          const sessionId = generateId();
          const now = new Date();

          const session: ReadingSession = {
            id: sessionId,
            documentId,
            documentHash,
            startedAt: now,
            duration: 0,
            startWordIndex: wordIndex,
            endWordIndex: wordIndex,
            wordsRead: 0,
            averageWPM: 0,
            maxWPM: 0,
            minWPM: 0,
            pauseCount: 0,
            totalPauseTime: 0,
            rewindCount: 0,
            speedAdjustments: [],
          };

          // Update document progress with new session count
          set((state) => {
            const progress = state.documents[documentHash];
            if (progress) {
              return {
                activeSession: session,
                documents: {
                  ...state.documents,
                  [documentHash]: {
                    ...progress,
                    sessionCount: progress.sessionCount + 1,
                    lastReadAt: now,
                  },
                },
              };
            }
            return { activeSession: session };
          });

          return sessionId;
        },

        endSession: () => {
          const state = get();
          const { activeSession } = state;

          if (!activeSession) {
            return null;
          }

          const now = new Date();
          const duration = Math.floor(
            (now.getTime() - activeSession.startedAt.getTime()) / 1000
          );

          const wordsRead = Math.max(
            0,
            activeSession.endWordIndex - activeSession.startWordIndex
          );

          // Calculate average WPM if we have duration and words
          const readingTime = duration - activeSession.totalPauseTime;
          const averageWPM =
            readingTime > 0 && wordsRead > 0
              ? Math.round((wordsRead / readingTime) * 60)
              : 0;

          const completedSession: ReadingSession = {
            ...activeSession,
            endedAt: now,
            duration,
            wordsRead,
            averageWPM,
          };

          set((state) => {
            // Update document progress
            const progress = state.documents[activeSession.documentHash];
            const updatedDocuments = progress
              ? {
                  ...state.documents,
                  [activeSession.documentHash]: {
                    ...progress,
                    totalReadingTime: progress.totalReadingTime + readingTime,
                    lastReadAt: now,
                    averageWPM:
                      progress.sessionCount > 0
                        ? Math.round(
                            (progress.averageWPM * (progress.sessionCount - 1) +
                              averageWPM) /
                              progress.sessionCount
                          )
                        : averageWPM,
                  },
                }
              : state.documents;

            return {
              activeSession: null,
              recentSessions: [completedSession, ...state.recentSessions].slice(
                0,
                state.maxRecentSessions
              ),
              documents: updatedDocuments,
            };
          });

          return completedSession;
        },

        pauseSession: () => {
          set((state) => {
            if (!state.activeSession) return state;

            return {
              activeSession: {
                ...state.activeSession,
                pauseCount: state.activeSession.pauseCount + 1,
              },
            };
          });
        },

        resumeSession: () => {
          // Currently just tracks that we resumed - could track pause duration
          const state = get();
          if (!state.activeSession) return;
        },

        // ========================================
        // Position Updates
        // ========================================

        updatePosition: (wordIndex, pageNumber) => {
          set((state) => {
            if (!state.activeSession) return state;

            const { documentHash } = state.activeSession;
            const progress = state.documents[documentHash];

            // Track rewinds
            const isRewind = wordIndex < state.activeSession.endWordIndex;

            // Update active session
            const updatedSession: ReadingSession = {
              ...state.activeSession,
              endWordIndex: Math.max(wordIndex, state.activeSession.endWordIndex),
              rewindCount: isRewind
                ? state.activeSession.rewindCount + 1
                : state.activeSession.rewindCount,
            };

            // Update document progress
            const updatedProgress = progress
              ? {
                  ...progress,
                  currentWordIndex: wordIndex,
                  currentPage: pageNumber,
                  percentComplete: calculateProgress(wordIndex, progress.totalWords),
                  isComplete:
                    wordIndex >= progress.totalWords - 1 ? true : progress.isComplete,
                  completedAt:
                    wordIndex >= progress.totalWords - 1 && !progress.isComplete
                      ? new Date()
                      : progress.completedAt,
                  lastReadAt: new Date(),
                }
              : null;

            return {
              activeSession: updatedSession,
              documents: updatedProgress
                ? {
                    ...state.documents,
                    [documentHash]: updatedProgress,
                  }
                : state.documents,
            };
          });
        },

        jumpToPosition: (position: DocumentPosition) => {
          const state = get();
          if (!state.activeSession) return;

          // Track as rewind if going backwards
          const isRewind = position.wordIndex < state.activeSession.endWordIndex;

          set({
            activeSession: {
              ...state.activeSession,
              rewindCount: isRewind
                ? state.activeSession.rewindCount + 1
                : state.activeSession.rewindCount,
            },
          });

          get().updatePosition(position.wordIndex, position.pageNumber);
        },

        recordSpeedChange: (fromWPM, toWPM) => {
          set((state) => {
            if (!state.activeSession) return state;

            const adjustment: SpeedAdjustment = {
              timestamp: new Date(),
              wordIndex: state.activeSession.endWordIndex,
              fromWPM,
              toWPM,
            };

            return {
              activeSession: {
                ...state.activeSession,
                speedAdjustments: [
                  ...state.activeSession.speedAdjustments,
                  adjustment,
                ],
                maxWPM: Math.max(state.activeSession.maxWPM, toWPM),
                minWPM:
                  state.activeSession.minWPM === 0
                    ? toWPM
                    : Math.min(state.activeSession.minWPM, toWPM),
              },
            };
          });
        },

        // ========================================
        // Progress Management
        // ========================================

        getProgress: (documentHash) => {
          return get().documents[documentHash] ?? null;
        },

        initializeProgress: (documentId, documentHash, totalWords, totalPages) => {
          set((state) => {
            // Don't overwrite existing progress
            if (state.documents[documentHash]) {
              return state;
            }

            const now = new Date();
            const progress: ReadingProgress = {
              documentId,
              documentHash,
              currentWordIndex: 0,
              currentPage: 1,
              totalWords,
              totalPages,
              percentComplete: 0,
              startedAt: now,
              lastReadAt: now,
              isComplete: false,
              totalReadingTime: 0,
              sessionCount: 0,
              averageWPM: 0,
              bookmarks: [],
            };

            return {
              documents: {
                ...state.documents,
                [documentHash]: progress,
              },
            };
          });
        },

        markComplete: (documentId) => {
          set((state) => {
            const progress = Object.values(state.documents).find(
              (p) => p.documentId === documentId
            );

            if (!progress) return state;

            return {
              documents: {
                ...state.documents,
                [progress.documentHash]: {
                  ...progress,
                  isComplete: true,
                  completedAt: new Date(),
                  percentComplete: 100,
                  currentWordIndex: progress.totalWords,
                },
              },
            };
          });
        },

        resetProgress: (documentId) => {
          set((state) => {
            const progress = Object.values(state.documents).find(
              (p) => p.documentId === documentId
            );

            if (!progress) return state;

            return {
              documents: {
                ...state.documents,
                [progress.documentHash]: {
                  ...progress,
                  currentWordIndex: 0,
                  currentPage: 1,
                  percentComplete: 0,
                  isComplete: false,
                  completedAt: undefined,
                  lastReadAt: new Date(),
                },
              },
            };
          });
        },

        deleteProgress: (documentHash) => {
          set((state) => {
            const { [documentHash]: _removed, ...remaining } = state.documents;
            return {
              documents: remaining,
              recentSessions: state.recentSessions.filter(
                (s) => s.documentHash !== documentHash
              ),
            };
          });
        },

        // ========================================
        // Bookmarks
        // ========================================

        addBookmark: (documentHash, bookmark) => {
          const state = get();
          const progress = state.documents[documentHash];

          if (!progress) return '';

          const bookmarkId = generateId();
          const newBookmark: Bookmark = {
            ...bookmark,
            id: bookmarkId,
            createdAt: new Date(),
          };

          set({
            documents: {
              ...state.documents,
              [documentHash]: {
                ...progress,
                bookmarks: [...progress.bookmarks, newBookmark],
              },
            },
          });

          return bookmarkId;
        },

        removeBookmark: (documentHash, bookmarkId) => {
          set((state) => {
            const progress = state.documents[documentHash];

            if (!progress) return state;

            return {
              documents: {
                ...state.documents,
                [documentHash]: {
                  ...progress,
                  bookmarks: progress.bookmarks.filter((b) => b.id !== bookmarkId),
                },
              },
            };
          });
        },

        updateBookmarkLabel: (documentHash, bookmarkId, label) => {
          set((state) => {
            const progress = state.documents[documentHash];

            if (!progress) return state;

            return {
              documents: {
                ...state.documents,
                [documentHash]: {
                  ...progress,
                  bookmarks: progress.bookmarks.map((b) =>
                    b.id === bookmarkId ? { ...b, label } : b
                  ),
                },
              },
            };
          });
        },

        getBookmarks: (documentHash) => {
          const progress = get().documents[documentHash];
          return progress?.bookmarks ?? [];
        },

        // ========================================
        // Session Queries
        // ========================================

        getSessionSummary: (documentHash) => {
          const sessions = get().recentSessions.filter(
            (s) => s.documentHash === documentHash
          );

          if (sessions.length === 0) return null;

          const totalTime = sessions.reduce((sum, s) => sum + s.duration, 0);
          const totalWPMSum = sessions.reduce(
            (sum, s) => sum + s.averageWPM * s.duration,
            0
          );
          const maxWPM = Math.max(...sessions.map((s) => s.maxWPM || 0));

          const sortedSessions = [...sessions].sort(
            (a, b) => a.startedAt.getTime() - b.startedAt.getTime()
          );

          return {
            totalSessions: sessions.length,
            totalTime,
            averageSessionDuration: Math.round(totalTime / sessions.length),
            longestSession: Math.max(...sessions.map((s) => s.duration)),
            averageWPM: totalTime > 0 ? Math.round(totalWPMSum / totalTime) : 0,
            maxWPM,
            firstSession: sortedSessions[0].startedAt,
            lastSession: sortedSessions[sortedSessions.length - 1].startedAt,
          };
        },

        getRecentSessions: (limit) => {
          const sessions = get().recentSessions;
          return limit ? sessions.slice(0, limit) : sessions;
        },

        getDocumentSessions: (documentHash) => {
          return get().recentSessions.filter((s) => s.documentHash === documentHash);
        },

        // ========================================
        // Bulk Operations
        // ========================================

        importProgress: (progress) => {
          set((state) => ({
            documents: {
              ...state.documents,
              ...progress,
            },
          }));
        },

        exportProgress: () => {
          return get().documents;
        },

        clearAllProgress: () => {
          set({
            documents: {},
            activeSession: null,
            recentSessions: [],
          });
        },

        clearOldSessions: (daysOld) => {
          const cutoffDate = new Date();
          cutoffDate.setDate(cutoffDate.getDate() - daysOld);

          set((state) => ({
            recentSessions: state.recentSessions.filter(
              (s) => s.startedAt.getTime() >= cutoffDate.getTime()
            ),
          }));
        },
      }),
      {
        name: 'rpdf:progress',
        storage: createJSONStorage(() => localStorage),
        partialize: (state) => ({
          documents: state.documents,
          recentSessions: state.recentSessions,
          maxRecentSessions: state.maxRecentSessions,
        }),
      }
    ),
    { name: 'progress-store' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

/**
 * Get progress for a document
 */
export const selectDocumentProgress = (
  state: ProgressStore,
  documentHash: string
): ReadingProgress | null => state.documents[documentHash] ?? null;

/**
 * Check if there's an active session
 */
export const selectHasActiveSession = (state: ProgressStore): boolean =>
  state.activeSession !== null;

/**
 * Get the active session's document hash
 */
export const selectActiveDocumentHash = (state: ProgressStore): string | null =>
  state.activeSession?.documentHash ?? null;

/**
 * Get all documents with progress
 */
export const selectDocumentsWithProgress = (state: ProgressStore): string[] =>
  Object.keys(state.documents);

/**
 * Get completion percentage for a document
 */
export const selectCompletionPercentage = (
  state: ProgressStore,
  documentHash: string
): number => state.documents[documentHash]?.percentComplete ?? 0;

/**
 * Get total reading time across all documents (in seconds)
 */
export const selectTotalReadingTime = (state: ProgressStore): number =>
  Object.values(state.documents).reduce(
    (sum, doc) => sum + doc.totalReadingTime,
    0
  );

/**
 * Get count of completed documents
 */
export const selectCompletedCount = (state: ProgressStore): number =>
  Object.values(state.documents).filter((doc) => doc.isComplete).length;

/**
 * Get total sessions count
 */
export const selectTotalSessionCount = (state: ProgressStore): number =>
  Object.values(state.documents).reduce(
    (sum, doc) => sum + doc.sessionCount,
    0
  );
