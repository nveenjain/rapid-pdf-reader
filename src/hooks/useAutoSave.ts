"use client";

import { useEffect, useRef, useCallback } from "react";
import { useProgressStore } from "@/stores/progressStore";
import { useStatsStore } from "@/stores/statsStore";
import { useReaderStore } from "@/stores/readerStore";

/**
 * Auto-save configuration
 */
interface AutoSaveConfig {
  /** Interval in milliseconds for saving during playback (default: 5000) */
  saveInterval?: number;
  /** Debounce delay in milliseconds for pause saves (default: 1000) */
  debounceDelay?: number;
  /** Whether auto-save is enabled (default: true) */
  enabled?: boolean;
}

/**
 * Auto-save state
 */
interface UseAutoSaveReturn {
  /** Manually trigger a save */
  saveNow: () => void;
  /** Whether a save is currently pending */
  isPending: boolean;
  /** Last save timestamp */
  lastSaveTime: Date | null;
}

/**
 * Auto-save progress hook.
 * - Saves every 5 seconds during playback
 * - Debounced save on pause
 * - Saves on unmount
 */
export function useAutoSave(config: AutoSaveConfig = {}): UseAutoSaveReturn {
  const {
    saveInterval = 5000,
    debounceDelay = 1000,
    enabled = true,
  } = config;

  const { activeSession, updatePosition, endSession } = useProgressStore();
  const { recordSessionEnd } = useStatsStore();
  const {
    currentWordIndex,
    isPlaying,
    currentDocument,
    rsvpWords,
    currentWPM,
  } = useReaderStore();

  const lastSaveTimeRef = useRef<Date | null>(null);
  const isPendingRef = useRef(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const intervalTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastSavedIndexRef = useRef<number>(0);
  const prevWPMRef = useRef<number>(currentWPM);

  // Perform the actual save
  const performSave = useCallback(() => {
    if (!activeSession || !currentDocument) return;

    // Calculate page number from word index (approximate)
    const totalWords = rsvpWords.length;
    const wordsPerPage = totalWords > 0 ? Math.ceil(totalWords / (currentDocument.pageCount || 1)) : 500;
    const pageNumber = Math.max(
      1,
      Math.ceil((currentWordIndex + 1) / wordsPerPage)
    );

    // Update position in progress store
    updatePosition(currentWordIndex, pageNumber);

    // Track words read (stored for future use)
    lastSavedIndexRef.current = currentWordIndex;

    // Update last save time
    lastSaveTimeRef.current = new Date();
    isPendingRef.current = false;
  }, [activeSession, currentDocument, currentWordIndex, rsvpWords.length, updatePosition]);

  // Debounced save (for pause events)
  const debouncedSave = useCallback(() => {
    if (!enabled) return;

    // Clear existing timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    isPendingRef.current = true;

    // Set new timer
    debounceTimerRef.current = setTimeout(() => {
      performSave();
    }, debounceDelay);
  }, [enabled, debounceDelay, performSave]);

  // Immediate save
  const saveNow = useCallback(() => {
    // Clear any pending debounce
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    performSave();
  }, [performSave]);

  // Set up interval save during playback
  useEffect(() => {
    if (!enabled || !isPlaying) {
      // Clear interval when not playing
      if (intervalTimerRef.current) {
        clearInterval(intervalTimerRef.current);
        intervalTimerRef.current = null;
      }
      return;
    }

    // Start interval save
    intervalTimerRef.current = setInterval(() => {
      performSave();
    }, saveInterval);

    return () => {
      if (intervalTimerRef.current) {
        clearInterval(intervalTimerRef.current);
        intervalTimerRef.current = null;
      }
    };
  }, [enabled, isPlaying, saveInterval, performSave]);

  // Debounced save on pause
  useEffect(() => {
    if (!enabled) return;

    // When playback stops, trigger a debounced save
    if (!isPlaying && activeSession) {
      debouncedSave();
    }
  }, [enabled, isPlaying, activeSession, debouncedSave]);

  // Save on position change (when not playing)
  useEffect(() => {
    if (!enabled || isPlaying) return;

    // Debounce saves when manually navigating
    debouncedSave();
  }, [enabled, isPlaying, currentWordIndex, debouncedSave]);

  // Save and end session on unmount
  useEffect(() => {
    return () => {
      // Clear all timers
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (intervalTimerRef.current) {
        clearInterval(intervalTimerRef.current);
      }

      // If there's an active session, end it and record stats
      const session = endSession();
      if (session && session.wordsRead > 0) {
        recordSessionEnd({
          documentId: session.documentId,
          wordsRead: session.wordsRead,
          duration: session.duration,
          averageWPM: session.averageWPM,
          maxWPM: session.maxWPM,
        });
      }
    };
    // Intentionally only run on unmount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track WPM changes for stats
  useEffect(() => {
    if (activeSession && currentWPM !== prevWPMRef.current) {
      const { recordSpeedChange } = useProgressStore.getState();
      recordSpeedChange(prevWPMRef.current, currentWPM);
      prevWPMRef.current = currentWPM;
    }
  }, [activeSession, currentWPM]);

  return {
    saveNow,
    isPending: isPendingRef.current,
    lastSaveTime: lastSaveTimeRef.current,
  };
}

/**
 * Hook to initialize a new session when a document is loaded
 */
export function useSessionInit() {
  const { currentDocument, rsvpWords } = useReaderStore();
  const { startSession, activeSession, initializeProgress } =
    useProgressStore();

  useEffect(() => {
    if (!currentDocument) return;

    // Initialize progress if not exists
    initializeProgress(
      currentDocument.id,
      currentDocument.hash, // Using hash for deduplication
      rsvpWords.length,
      currentDocument.pageCount
    );

    // Start a new session if not already active for this document
    if (!activeSession || activeSession.documentId !== currentDocument.id) {
      startSession(currentDocument.id, currentDocument.hash, 0);
    }
  }, [
    currentDocument,
    rsvpWords.length,
    activeSession,
    startSession,
    initializeProgress,
  ]);
}
