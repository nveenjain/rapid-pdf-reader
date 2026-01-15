import type {
  PDFDocument,
  ReadingProgress,
  ReadingSession,
  AppSettings,
  DocumentStats,
  GlobalStats,
  DocumentPage,
} from '@/types';
import { CURRENT_SCHEMA_VERSION } from '@/types';
import type { IPersistenceAdapter } from './interface';
import { PersistenceError } from './interface';
import { migrate } from './migrations';

// Storage key prefixes for organization
const KEYS = {
  DOCUMENTS: 'rpdf:documents:',
  PROGRESS: 'rpdf:progress:',
  SESSIONS: 'rpdf:sessions:',
  SESSION_INDEX: 'rpdf:session_index',
  SETTINGS: 'rpdf:settings',
  STATS: 'rpdf:stats:',
  TEXT_CACHE: 'rpdf:text:',
  SCHEMA_VERSION: 'rpdf:schema_version',
  DOCUMENT_INDEX: 'rpdf:document_index',
} as const;

/**
 * Serializes an object to JSON, converting Date objects to ISO strings
 */
function serialize<T>(data: T): string {
  return JSON.stringify(data, (_key, value) => {
    if (value instanceof Date) {
      return { __type: 'Date', value: value.toISOString() };
    }
    return value;
  });
}

/**
 * Deserializes JSON, converting ISO date strings back to Date objects
 */
function deserialize<T>(json: string): T {
  return JSON.parse(json, (_key, value) => {
    if (value && typeof value === 'object' && value.__type === 'Date') {
      return new Date(value.value);
    }
    // Handle legacy date strings that weren't wrapped
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
      const date = new Date(value);
      if (!isNaN(date.getTime())) {
        return date;
      }
    }
    return value;
  });
}

/**
 * Safely get an item from localStorage
 */
function getItem<T>(key: string): T | null {
  try {
    const item = localStorage.getItem(key);
    if (item === null) {
      return null;
    }
    return deserialize<T>(item);
  } catch (error) {
    console.error(`Error reading from localStorage key "${key}":`, error);
    return null;
  }
}

/**
 * Safely set an item in localStorage
 */
function setItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, serialize(value));
  } catch (error) {
    if (error instanceof Error && error.name === 'QuotaExceededError') {
      throw new PersistenceError(
        'Storage quota exceeded. Please clear some data.',
        'setItem',
        error
      );
    }
    throw new PersistenceError(
      `Failed to save data to storage`,
      'setItem',
      error instanceof Error ? error : undefined
    );
  }
}

/**
 * Safely remove an item from localStorage
 */
function removeItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error(`Error removing localStorage key "${key}":`, error);
  }
}

/**
 * Get or initialize a string array index
 */
function getIndex(key: string): string[] {
  return getItem<string[]>(key) ?? [];
}

/**
 * Add an item to an index if not already present
 */
function addToIndex(key: string, value: string): void {
  const index = getIndex(key);
  if (!index.includes(value)) {
    index.push(value);
    setItem(key, index);
  }
}

/**
 * Remove an item from an index
 */
function removeFromIndex(key: string, value: string): void {
  const index = getIndex(key);
  const newIndex = index.filter((item) => item !== value);
  setItem(key, newIndex);
}

/**
 * localStorage implementation of IPersistenceAdapter
 */
export class LocalStorageAdapter implements IPersistenceAdapter {
  private initialized = false;

  constructor() {
    this.ensureInitialized();
  }

  /**
   * Ensure the adapter is initialized and migrations are run
   */
  private ensureInitialized(): void {
    if (this.initialized || typeof window === 'undefined') {
      return;
    }

    const storedVersion = getItem<number>(KEYS.SCHEMA_VERSION) ?? 0;

    if (storedVersion < CURRENT_SCHEMA_VERSION) {
      migrate(storedVersion, CURRENT_SCHEMA_VERSION);
      setItem(KEYS.SCHEMA_VERSION, CURRENT_SCHEMA_VERSION);
    }

    this.initialized = true;
  }

  // Document methods
  async saveDocument(doc: PDFDocument): Promise<void> {
    try {
      const key = `${KEYS.DOCUMENTS}${doc.hash}`;
      setItem(key, doc);
      addToIndex(KEYS.DOCUMENT_INDEX, doc.hash);
    } catch (error) {
      throw new PersistenceError(
        `Failed to save document: ${doc.filename}`,
        'saveDocument',
        error instanceof Error ? error : undefined
      );
    }
  }

  async getDocument(hash: string): Promise<PDFDocument | null> {
    try {
      const key = `${KEYS.DOCUMENTS}${hash}`;
      return getItem<PDFDocument>(key);
    } catch (error) {
      throw new PersistenceError(
        `Failed to get document: ${hash}`,
        'getDocument',
        error instanceof Error ? error : undefined
      );
    }
  }

  async listDocuments(): Promise<PDFDocument[]> {
    try {
      const index = getIndex(KEYS.DOCUMENT_INDEX);
      const documents: PDFDocument[] = [];

      for (const hash of index) {
        const doc = await this.getDocument(hash);
        if (doc) {
          documents.push(doc);
        }
      }

      // Sort by extractedAt (most recent first)
      return documents.sort((a, b) => {
        return b.extractedAt.getTime() - a.extractedAt.getTime();
      });
    } catch (error) {
      throw new PersistenceError(
        'Failed to list documents',
        'listDocuments',
        error instanceof Error ? error : undefined
      );
    }
  }

  async deleteDocument(hash: string): Promise<void> {
    try {
      // Remove document
      removeItem(`${KEYS.DOCUMENTS}${hash}`);
      removeFromIndex(KEYS.DOCUMENT_INDEX, hash);

      // Remove associated data
      await this.deleteProgress(hash);
      removeItem(`${KEYS.STATS}${hash}`);
      removeItem(`${KEYS.TEXT_CACHE}${hash}`);

      // Remove sessions for this document
      const sessionIndex = getIndex(KEYS.SESSION_INDEX);
      const sessionsToRemove = sessionIndex.filter((id) => {
        const session = getItem<ReadingSession>(`${KEYS.SESSIONS}${id}`);
        return session?.documentHash === hash;
      });

      for (const sessionId of sessionsToRemove) {
        removeItem(`${KEYS.SESSIONS}${sessionId}`);
        removeFromIndex(KEYS.SESSION_INDEX, sessionId);
      }
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete document: ${hash}`,
        'deleteDocument',
        error instanceof Error ? error : undefined
      );
    }
  }

  // Progress methods
  async saveProgress(progress: ReadingProgress): Promise<void> {
    try {
      const key = `${KEYS.PROGRESS}${progress.documentHash}`;
      setItem(key, progress);
    } catch (error) {
      throw new PersistenceError(
        `Failed to save progress for document: ${progress.documentHash}`,
        'saveProgress',
        error instanceof Error ? error : undefined
      );
    }
  }

  async getProgress(hash: string): Promise<ReadingProgress | null> {
    try {
      const key = `${KEYS.PROGRESS}${hash}`;
      return getItem<ReadingProgress>(key);
    } catch (error) {
      throw new PersistenceError(
        `Failed to get progress for document: ${hash}`,
        'getProgress',
        error instanceof Error ? error : undefined
      );
    }
  }

  async deleteProgress(hash: string): Promise<void> {
    try {
      const key = `${KEYS.PROGRESS}${hash}`;
      removeItem(key);
    } catch (error) {
      throw new PersistenceError(
        `Failed to delete progress for document: ${hash}`,
        'deleteProgress',
        error instanceof Error ? error : undefined
      );
    }
  }

  // Session methods
  async saveSession(session: ReadingSession): Promise<void> {
    try {
      const key = `${KEYS.SESSIONS}${session.id}`;
      setItem(key, session);
      addToIndex(KEYS.SESSION_INDEX, session.id);
    } catch (error) {
      throw new PersistenceError(
        `Failed to save session: ${session.id}`,
        'saveSession',
        error instanceof Error ? error : undefined
      );
    }
  }

  async getSessions(hash: string): Promise<ReadingSession[]> {
    try {
      const allSessions = await this.getAllSessions();
      return allSessions
        .filter((session) => session.documentHash === hash)
        .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
    } catch (error) {
      throw new PersistenceError(
        `Failed to get sessions for document: ${hash}`,
        'getSessions',
        error instanceof Error ? error : undefined
      );
    }
  }

  async getAllSessions(): Promise<ReadingSession[]> {
    try {
      const index = getIndex(KEYS.SESSION_INDEX);
      const sessions: ReadingSession[] = [];

      for (const id of index) {
        const session = getItem<ReadingSession>(`${KEYS.SESSIONS}${id}`);
        if (session) {
          sessions.push(session);
        }
      }

      return sessions.sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime());
    } catch (error) {
      throw new PersistenceError(
        'Failed to get all sessions',
        'getAllSessions',
        error instanceof Error ? error : undefined
      );
    }
  }

  // Settings methods
  async saveSettings(settings: AppSettings): Promise<void> {
    try {
      setItem(KEYS.SETTINGS, settings);
    } catch (error) {
      throw new PersistenceError(
        'Failed to save settings',
        'saveSettings',
        error instanceof Error ? error : undefined
      );
    }
  }

  async getSettings(): Promise<AppSettings | null> {
    try {
      return getItem<AppSettings>(KEYS.SETTINGS);
    } catch (error) {
      throw new PersistenceError(
        'Failed to get settings',
        'getSettings',
        error instanceof Error ? error : undefined
      );
    }
  }

  // Statistics methods
  async saveDocumentStats(stats: DocumentStats): Promise<void> {
    try {
      const key = `${KEYS.STATS}${stats.documentId}`;
      setItem(key, stats);
    } catch (error) {
      throw new PersistenceError(
        `Failed to save stats for document: ${stats.documentId}`,
        'saveDocumentStats',
        error instanceof Error ? error : undefined
      );
    }
  }

  async getDocumentStats(hash: string): Promise<DocumentStats | null> {
    try {
      const key = `${KEYS.STATS}${hash}`;
      return getItem<DocumentStats>(key);
    } catch (error) {
      throw new PersistenceError(
        `Failed to get stats for document: ${hash}`,
        'getDocumentStats',
        error instanceof Error ? error : undefined
      );
    }
  }

  async getGlobalStats(): Promise<GlobalStats> {
    try {
      const documents = await this.listDocuments();
      const allSessions = await this.getAllSessions();

      let totalReadingTime = 0;
      let totalWordsRead = 0;
      let documentsCompleted = 0;
      let personalBestWPM = 0;
      let personalBestDocument: string | undefined;
      let personalBestDate: Date | undefined;
      let totalSessionDuration = 0;
      let longestSession = 0;

      // Calculate totals from document stats
      for (const doc of documents) {
        const stats = await this.getDocumentStats(doc.hash);
        if (stats) {
          totalReadingTime += stats.totalReadingTime;
          totalWordsRead += stats.wordsRead;
          if (stats.timesCompleted > 0) {
            documentsCompleted++;
          }
          if (stats.fastestWPM > personalBestWPM) {
            personalBestWPM = stats.fastestWPM;
            personalBestDocument = doc.filename;
            personalBestDate = stats.lastRead;
          }
        }
      }

      // Calculate session statistics
      for (const session of allSessions) {
        totalSessionDuration += session.duration;
        if (session.duration > longestSession) {
          longestSession = session.duration;
        }
      }

      // Calculate average WPM from sessions
      const sessionsWithWPM = allSessions.filter((s) => s.averageWPM > 0);
      const overallAverageWPM =
        sessionsWithWPM.length > 0
          ? sessionsWithWPM.reduce((sum, s) => sum + s.averageWPM, 0) / sessionsWithWPM.length
          : 0;

      const averageSessionDuration =
        allSessions.length > 0 ? totalSessionDuration / allSessions.length : 0;

      // Calculate streaks
      const { currentStreak, longestStreak, lastActiveDate } = this.calculateStreaks(allSessions);

      return {
        totalDocuments: documents.length,
        documentsCompleted,
        totalWordsRead,
        totalReadingTime,
        overallAverageWPM: Math.round(overallAverageWPM),
        personalBestWPM,
        personalBestDocument,
        personalBestDate,
        totalSessions: allSessions.length,
        averageSessionDuration: Math.round(averageSessionDuration),
        longestSession,
        currentStreak,
        longestStreak,
        trackingSince: documents.length > 0 ? documents[documents.length - 1].extractedAt : new Date(),
        lastActivity: lastActiveDate ?? new Date(),
      };
    } catch (error) {
      throw new PersistenceError(
        'Failed to get global stats',
        'getGlobalStats',
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Calculate reading streaks from sessions
   */
  private calculateStreaks(sessions: ReadingSession[]): {
    currentStreak: number;
    longestStreak: number;
    lastActiveDate?: Date;
  } {
    if (sessions.length === 0) {
      return { currentStreak: 0, longestStreak: 0 };
    }

    // Get unique dates (in local timezone)
    const uniqueDates = new Set<string>();
    for (const session of sessions) {
      const date = session.startedAt;
      const dateStr = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
      uniqueDates.add(dateStr);
    }

    // Convert to sorted array of Date objects
    const sortedDates = Array.from(uniqueDates)
      .map((dateStr) => {
        const [year, month, day] = dateStr.split('-').map(Number);
        return new Date(year, month, day);
      })
      .sort((a, b) => b.getTime() - a.getTime());

    if (sortedDates.length === 0) {
      return { currentStreak: 0, longestStreak: 0 };
    }

    const lastActiveDate = sortedDates[0];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Check if streak is current (today or yesterday)
    const lastActiveDateNormalized = new Date(lastActiveDate);
    lastActiveDateNormalized.setHours(0, 0, 0, 0);

    const isStreakCurrent =
      lastActiveDateNormalized.getTime() === today.getTime() ||
      lastActiveDateNormalized.getTime() === yesterday.getTime();

    // Calculate streaks
    let currentStreak = 0;
    let longestStreak = 0;
    let streak = 1;

    for (let i = 0; i < sortedDates.length - 1; i++) {
      const current = sortedDates[i];
      const next = sortedDates[i + 1];

      const diffDays = Math.round(
        (current.getTime() - next.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (diffDays === 1) {
        streak++;
      } else {
        if (i === 0 || currentStreak === 0) {
          currentStreak = isStreakCurrent ? streak : 0;
        }
        longestStreak = Math.max(longestStreak, streak);
        streak = 1;
      }
    }

    // Handle final streak
    if (currentStreak === 0 && isStreakCurrent) {
      currentStreak = streak;
    }
    longestStreak = Math.max(longestStreak, streak);

    return { currentStreak, longestStreak, lastActiveDate };
  }

  // Extracted text cache methods
  async saveExtractedText(hash: string, pages: DocumentPage[]): Promise<void> {
    try {
      const key = `${KEYS.TEXT_CACHE}${hash}`;
      setItem(key, pages);
    } catch (error) {
      // If quota exceeded, try to clear old caches
      if (error instanceof PersistenceError && error.cause?.name === 'QuotaExceededError') {
        console.warn('Storage quota exceeded when saving text cache. Clearing old caches...');
        await this.clearOldTextCaches();
        // Try again
        try {
          const key = `${KEYS.TEXT_CACHE}${hash}`;
          setItem(key, pages);
          return;
        } catch (retryError) {
          throw new PersistenceError(
            `Failed to save extracted text for document: ${hash}. Storage may be full.`,
            'saveExtractedText',
            retryError instanceof Error ? retryError : undefined
          );
        }
      }
      throw new PersistenceError(
        `Failed to save extracted text for document: ${hash}`,
        'saveExtractedText',
        error instanceof Error ? error : undefined
      );
    }
  }

  async getExtractedText(hash: string): Promise<DocumentPage[] | null> {
    try {
      const key = `${KEYS.TEXT_CACHE}${hash}`;
      return getItem<DocumentPage[]>(key);
    } catch (error) {
      throw new PersistenceError(
        `Failed to get extracted text for document: ${hash}`,
        'getExtractedText',
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Clear old text caches to free up space
   */
  private async clearOldTextCaches(): Promise<void> {
    const documents = await this.listDocuments();

    // Sort by extractedAt, oldest first
    documents.sort((a, b) => {
      return a.extractedAt.getTime() - b.extractedAt.getTime();
    });

    // Clear caches for oldest half of documents
    const toClear = documents.slice(0, Math.ceil(documents.length / 2));
    for (const doc of toClear) {
      removeItem(`${KEYS.TEXT_CACHE}${doc.hash}`);
    }
  }

  /**
   * Clear all stored data (use with caution)
   */
  async clearAll(): Promise<void> {
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('rpdf:')) {
        keysToRemove.push(key);
      }
    }

    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }

    this.initialized = false;
    this.ensureInitialized();
  }

  /**
   * Export all data for backup
   */
  async exportData(): Promise<Record<string, unknown>> {
    const data: Record<string, unknown> = {};

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('rpdf:')) {
        const value = localStorage.getItem(key);
        if (value) {
          data[key] = deserialize(value);
        }
      }
    }

    return data;
  }

  /**
   * Import data from backup
   */
  async importData(data: Record<string, unknown>): Promise<void> {
    for (const [key, value] of Object.entries(data)) {
      if (key.startsWith('rpdf:')) {
        setItem(key, value);
      }
    }

    this.initialized = false;
    this.ensureInitialized();
  }

  /**
   * Get storage usage statistics
   */
  getStorageStats(): { used: number; total: number; percentage: number } {
    let used = 0;

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('rpdf:')) {
        const value = localStorage.getItem(key);
        if (value) {
          // Calculate size in bytes (UTF-16 encoding)
          used += (key.length + value.length) * 2;
        }
      }
    }

    // Estimate total available (usually ~5MB for localStorage)
    const total = 5 * 1024 * 1024;
    const percentage = (used / total) * 100;

    return { used, total, percentage };
  }
}
