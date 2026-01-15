import type {
  PDFDocument,
  ReadingProgress,
  ReadingSession,
  AppSettings,
  DocumentStats,
  GlobalStats,
  DocumentPage,
} from '@/types';

/**
 * Interface for persistence adapters.
 * Implementations can use localStorage, IndexedDB, or any other storage mechanism.
 */
export interface IPersistenceAdapter {
  // Documents
  /**
   * Save or update a PDF document record
   */
  saveDocument(doc: PDFDocument): Promise<void>;

  /**
   * Get a document by its hash
   */
  getDocument(hash: string): Promise<PDFDocument | null>;

  /**
   * List all stored documents
   */
  listDocuments(): Promise<PDFDocument[]>;

  /**
   * Delete a document and all associated data
   */
  deleteDocument(hash: string): Promise<void>;

  // Progress
  /**
   * Save reading progress for a document
   */
  saveProgress(progress: ReadingProgress): Promise<void>;

  /**
   * Get reading progress for a document
   */
  getProgress(hash: string): Promise<ReadingProgress | null>;

  /**
   * Delete reading progress for a document
   */
  deleteProgress(hash: string): Promise<void>;

  // Sessions
  /**
   * Save a reading session
   */
  saveSession(session: ReadingSession): Promise<void>;

  /**
   * Get all sessions for a specific document
   */
  getSessions(hash: string): Promise<ReadingSession[]>;

  /**
   * Get all sessions across all documents
   */
  getAllSessions(): Promise<ReadingSession[]>;

  // Settings
  /**
   * Save application settings
   */
  saveSettings(settings: AppSettings): Promise<void>;

  /**
   * Get application settings
   */
  getSettings(): Promise<AppSettings | null>;

  // Statistics
  /**
   * Save statistics for a specific document
   */
  saveDocumentStats(stats: DocumentStats): Promise<void>;

  /**
   * Get statistics for a specific document
   */
  getDocumentStats(hash: string): Promise<DocumentStats | null>;

  /**
   * Get global statistics across all documents
   */
  getGlobalStats(): Promise<GlobalStats>;

  // Extracted text cache
  /**
   * Save extracted text pages for a document
   */
  saveExtractedText(hash: string, pages: DocumentPage[]): Promise<void>;

  /**
   * Get extracted text pages for a document
   */
  getExtractedText(hash: string): Promise<DocumentPage[] | null>;
}

/**
 * Error thrown when a persistence operation fails
 */
export class PersistenceError extends Error {
  constructor(
    message: string,
    public readonly operation: string,
    public readonly cause?: Error
  ) {
    super(message);
    this.name = 'PersistenceError';
  }
}
