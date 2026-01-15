// Export the interface and error types
export type { IPersistenceAdapter } from './interface';
export { PersistenceError } from './interface';

// Export the localStorage implementation
export { LocalStorageAdapter } from './localStorage';

// Export migration utilities
export {
  migrate,
  migrateWithBackup,
  MigrationError,
  registerMigration,
  hasMigration,
  getLatestMigrationVersion,
  createBackup,
  restoreBackup,
} from './migrations';

// Re-export relevant types from @/types for convenience
export type {
  PDFDocument,
  ReadingProgress,
  ReadingSession,
  AppSettings,
  DocumentStats,
  GlobalStats,
  DocumentPage,
  Bookmark,
  DisplaySettings,
  SmartPauseSettings,
  SchemaVersion,
} from '@/types';

export { CURRENT_SCHEMA_VERSION } from '@/types';

import type { IPersistenceAdapter } from './interface';
import type { GlobalStats } from '@/types';
import { LocalStorageAdapter } from './localStorage';

/**
 * The default persistence adapter instance.
 * Uses localStorage for browser environments.
 *
 * Usage:
 * ```typescript
 * import { persistence } from '@/persistence';
 *
 * // Save a document
 * await persistence.saveDocument(doc);
 *
 * // Get all documents
 * const docs = await persistence.listDocuments();
 * ```
 */
let defaultAdapter: IPersistenceAdapter | null = null;

/**
 * Get the default persistence adapter.
 * Creates a new LocalStorageAdapter if one doesn't exist.
 *
 * Note: This is a factory function to handle SSR environments
 * where localStorage is not available during initial module load.
 */
export function getPersistence(): IPersistenceAdapter {
  if (typeof window === 'undefined') {
    // Return a no-op adapter for SSR
    return createNoOpAdapter();
  }

  if (!defaultAdapter) {
    defaultAdapter = new LocalStorageAdapter();
  }

  return defaultAdapter;
}

/**
 * Set a custom persistence adapter.
 * Useful for testing or using alternative storage backends.
 */
export function setPersistence(adapter: IPersistenceAdapter): void {
  defaultAdapter = adapter;
}

/**
 * Reset the persistence adapter to its default state.
 * Creates a new LocalStorageAdapter on next access.
 */
export function resetPersistence(): void {
  defaultAdapter = null;
}

/**
 * Create a no-op adapter for SSR environments.
 * All operations return empty/null values and don't persist anything.
 */
function createNoOpAdapter(): IPersistenceAdapter {
  const emptyGlobalStats: GlobalStats = {
    totalDocuments: 0,
    documentsCompleted: 0,
    totalWordsRead: 0,
    totalReadingTime: 0,
    overallAverageWPM: 0,
    personalBestWPM: 0,
    totalSessions: 0,
    averageSessionDuration: 0,
    longestSession: 0,
    currentStreak: 0,
    longestStreak: 0,
    trackingSince: new Date(),
    lastActivity: new Date(),
  };

  return {
    saveDocument: async () => {},
    getDocument: async () => null,
    listDocuments: async () => [],
    deleteDocument: async () => {},
    saveProgress: async () => {},
    getProgress: async () => null,
    deleteProgress: async () => {},
    saveSession: async () => {},
    getSessions: async () => [],
    getAllSessions: async () => [],
    saveSettings: async () => {},
    getSettings: async () => null,
    saveDocumentStats: async () => {},
    getDocumentStats: async () => null,
    getGlobalStats: async () => emptyGlobalStats,
    saveExtractedText: async () => {},
    getExtractedText: async () => null,
  };
}

/**
 * Convenience export for direct access to persistence.
 * Use getPersistence() instead if you need to ensure the adapter exists.
 *
 * @deprecated Prefer using getPersistence() function for SSR compatibility
 */
export const persistence: IPersistenceAdapter = new Proxy({} as IPersistenceAdapter, {
  get(_target, prop: keyof IPersistenceAdapter) {
    return getPersistence()[prop];
  },
});
