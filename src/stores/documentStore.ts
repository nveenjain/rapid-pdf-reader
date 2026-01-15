import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type {
  PDFDocument,
  DocumentPage,
  DocumentLoadingState,
} from '@/types';

// ============================================================================
// Types
// ============================================================================

/**
 * Document tab for multi-document support
 */
export interface DocumentTab {
  id: string;
  documentId: string;
  documentHash: string;
  name: string;
  isActive: boolean;
  openedAt: Date;
  lastAccessedAt: Date;
}

/**
 * Cached document data
 */
export interface CachedDocument {
  document: PDFDocument;
  pages: DocumentPage[];
  cachedAt: Date;
}

export interface DocumentState {
  // Tabs
  tabs: DocumentTab[];
  activeTabId: string | null;

  // Document cache
  documents: Record<string, CachedDocument>;

  // Loading state
  loadingState: DocumentLoadingState;

  // Recent documents
  recentDocuments: PDFDocument[];
  maxRecentDocuments: number;
}

export interface DocumentActions {
  // Tab management
  addTab: (document: PDFDocument) => string;
  removeTab: (tabId: string) => void;
  setActiveTab: (tabId: string) => void;
  updateTab: (tabId: string, updates: Partial<DocumentTab>) => void;
  getActiveTab: () => DocumentTab | null;
  getTabByDocumentId: (documentId: string) => DocumentTab | null;
  reorderTabs: (fromIndex: number, toIndex: number) => void;
  closeAllTabs: () => void;
  closeOtherTabs: (tabId: string) => void;

  // Document management
  addDocument: (document: PDFDocument, pages: DocumentPage[]) => void;
  removeDocument: (documentId: string) => void;
  getDocument: (documentId: string) => CachedDocument | null;
  updateDocument: (documentId: string, updates: Partial<PDFDocument>) => void;
  clearDocumentCache: () => void;

  // Loading state
  setLoadingState: (state: DocumentLoadingState) => void;
  setLoadingProgress: (progress: number, message?: string) => void;
  setLoadingError: (error: string) => void;
  resetLoadingState: () => void;

  // Recent documents
  addToRecent: (document: PDFDocument) => void;
  removeFromRecent: (documentId: string) => void;
  clearRecentDocuments: () => void;

  // Utility
  isDocumentOpen: (documentId: string) => boolean;
  getOpenDocumentCount: () => number;
}

export type DocumentStore = DocumentState & DocumentActions;

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generate a unique tab ID
 */
function generateTabId(): string {
  return `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// ============================================================================
// Initial State
// ============================================================================

const initialState: DocumentState = {
  tabs: [],
  activeTabId: null,
  documents: {},
  loadingState: { status: 'idle' },
  recentDocuments: [],
  maxRecentDocuments: 10,
};

// ============================================================================
// Store
// ============================================================================

export const useDocumentStore = create<DocumentStore>()(
  devtools(
    persist(
      (set, get) => ({
        ...initialState,

        // ========================================
        // Tab Management
        // ========================================

        addTab: (document: PDFDocument) => {
          const state = get();

          // Check if document is already open
          const existingTab = state.tabs.find(
            (tab) => tab.documentId === document.id
          );

          if (existingTab) {
            // Activate existing tab
            set({
              activeTabId: existingTab.id,
              tabs: state.tabs.map((tab) =>
                tab.id === existingTab.id
                  ? { ...tab, isActive: true, lastAccessedAt: new Date() }
                  : { ...tab, isActive: false }
              ),
            });
            return existingTab.id;
          }

          // Create new tab
          const tabId = generateTabId();
          const newTab: DocumentTab = {
            id: tabId,
            documentId: document.id,
            documentHash: document.hash,
            name: document.filename,
            isActive: true,
            openedAt: new Date(),
            lastAccessedAt: new Date(),
          };

          set({
            tabs: [
              ...state.tabs.map((tab) => ({ ...tab, isActive: false })),
              newTab,
            ],
            activeTabId: tabId,
          });

          // Add to recent documents
          get().addToRecent(document);

          return tabId;
        },

        removeTab: (tabId: string) => {
          const state = get();
          const tabIndex = state.tabs.findIndex((tab) => tab.id === tabId);

          if (tabIndex === -1) return;

          const newTabs = state.tabs.filter((tab) => tab.id !== tabId);

          // Determine new active tab
          let newActiveId: string | null = null;
          if (state.activeTabId === tabId && newTabs.length > 0) {
            // Activate the tab to the left, or the first tab if closing the first one
            const newIndex = Math.max(0, tabIndex - 1);
            newActiveId = newTabs[newIndex].id;
            newTabs[newIndex] = { ...newTabs[newIndex], isActive: true };
          } else if (state.activeTabId !== tabId) {
            newActiveId = state.activeTabId;
          }

          set({
            tabs: newTabs,
            activeTabId: newActiveId,
          });
        },

        setActiveTab: (tabId: string) => {
          const state = get();
          const tab = state.tabs.find((t) => t.id === tabId);

          if (!tab) return;

          set({
            activeTabId: tabId,
            tabs: state.tabs.map((t) =>
              t.id === tabId
                ? { ...t, isActive: true, lastAccessedAt: new Date() }
                : { ...t, isActive: false }
            ),
          });
        },

        updateTab: (tabId: string, updates: Partial<DocumentTab>) => {
          set((state) => ({
            tabs: state.tabs.map((tab) =>
              tab.id === tabId ? { ...tab, ...updates } : tab
            ),
          }));
        },

        getActiveTab: () => {
          const state = get();
          return state.tabs.find((tab) => tab.id === state.activeTabId) ?? null;
        },

        getTabByDocumentId: (documentId: string) => {
          const state = get();
          return state.tabs.find((tab) => tab.documentId === documentId) ?? null;
        },

        reorderTabs: (fromIndex: number, toIndex: number) => {
          set((state) => {
            const newTabs = [...state.tabs];
            const [removed] = newTabs.splice(fromIndex, 1);
            newTabs.splice(toIndex, 0, removed);
            return { tabs: newTabs };
          });
        },

        closeAllTabs: () => {
          set({
            tabs: [],
            activeTabId: null,
          });
        },

        closeOtherTabs: (tabId: string) => {
          set((state) => {
            const targetTab = state.tabs.find((tab) => tab.id === tabId);
            if (!targetTab) return state;

            return {
              tabs: [{ ...targetTab, isActive: true }],
              activeTabId: tabId,
            };
          });
        },

        // ========================================
        // Document Management
        // ========================================

        addDocument: (document: PDFDocument, pages: DocumentPage[]) => {
          set((state) => ({
            documents: {
              ...state.documents,
              [document.id]: {
                document,
                pages,
                cachedAt: new Date(),
              },
            },
          }));
        },

        removeDocument: (documentId: string) => {
          set((state) => {
            const { [documentId]: _removed, ...remaining } = state.documents;
            return { documents: remaining };
          });
        },

        getDocument: (documentId: string) => {
          const state = get();
          return state.documents[documentId] ?? null;
        },

        updateDocument: (documentId: string, updates: Partial<PDFDocument>) => {
          set((state) => {
            const cached = state.documents[documentId];
            if (!cached) return state;

            return {
              documents: {
                ...state.documents,
                [documentId]: {
                  ...cached,
                  document: { ...cached.document, ...updates },
                },
              },
            };
          });
        },

        clearDocumentCache: () => {
          set({ documents: {} });
        },

        // ========================================
        // Loading State
        // ========================================

        setLoadingState: (loadingState: DocumentLoadingState) => {
          set({ loadingState });
        },

        setLoadingProgress: (progress: number, message?: string) => {
          const state = get();
          if (state.loadingState.status === 'loading') {
            set({
              loadingState: {
                status: 'loading',
                progress,
                message: message ?? state.loadingState.message,
              },
            });
          } else if (state.loadingState.status === 'extracting') {
            set({
              loadingState: {
                ...state.loadingState,
                progress,
              },
            });
          }
        },

        setLoadingError: (error: string) => {
          set({
            loadingState: { status: 'error', error },
          });
        },

        resetLoadingState: () => {
          set({
            loadingState: { status: 'idle' },
          });
        },

        // ========================================
        // Recent Documents
        // ========================================

        addToRecent: (document: PDFDocument) => {
          set((state) => {
            // Remove if already exists
            const filtered = state.recentDocuments.filter(
              (doc) => doc.id !== document.id
            );

            // Add to beginning
            const updated = [document, ...filtered];

            // Limit to max
            return {
              recentDocuments: updated.slice(0, state.maxRecentDocuments),
            };
          });
        },

        removeFromRecent: (documentId: string) => {
          set((state) => ({
            recentDocuments: state.recentDocuments.filter(
              (doc) => doc.id !== documentId
            ),
          }));
        },

        clearRecentDocuments: () => {
          set({ recentDocuments: [] });
        },

        // ========================================
        // Utility
        // ========================================

        isDocumentOpen: (documentId: string) => {
          const state = get();
          return state.tabs.some((tab) => tab.documentId === documentId);
        },

        getOpenDocumentCount: () => {
          const state = get();
          return state.tabs.length;
        },
      }),
      {
        name: 'document-store',
        partialize: (state) => ({
          recentDocuments: state.recentDocuments,
          maxRecentDocuments: state.maxRecentDocuments,
        }),
      }
    ),
    { name: 'document-store' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

/**
 * Get the active document data
 */
export const selectActiveDocument = (state: DocumentStore): CachedDocument | null => {
  const activeTab = state.tabs.find((tab) => tab.id === state.activeTabId);
  if (!activeTab) return null;
  return state.documents[activeTab.documentId] ?? null;
};

/**
 * Get all open document IDs
 */
export const selectOpenDocumentIds = (state: DocumentStore): string[] =>
  state.tabs.map((tab) => tab.documentId);

/**
 * Check if any document is loading
 */
export const selectIsLoading = (state: DocumentStore): boolean =>
  state.loadingState.status === 'loading' ||
  state.loadingState.status === 'extracting';

/**
 * Get loading progress percentage
 */
export const selectLoadingProgress = (state: DocumentStore): number => {
  if (state.loadingState.status === 'loading') {
    return state.loadingState.progress;
  }
  if (state.loadingState.status === 'extracting') {
    return state.loadingState.progress;
  }
  return 0;
};
