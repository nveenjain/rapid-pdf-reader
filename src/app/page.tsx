"use client";

import { useCallback, useMemo, useState } from "react";
import { SplitPanel } from "@/components/layout/SplitPanel";
import { TabBar } from "@/components/layout/TabBar";
import { Header } from "@/components/layout/Header";
import { PDFViewer } from "@/components/pdf/PDFViewer";
import { PDFUploader } from "@/components/pdf/PDFUploader";
import { RSVPDisplay } from "@/components/rsvp/RSVPDisplay";
import { RSVPControls } from "@/components/rsvp/RSVPControls";
import { FocusMode } from "@/components/rsvp/FocusMode";
import { useReaderStore } from "@/stores/readerStore";
import { useDocumentStore } from "@/stores/documentStore";
import { useSettingsStore } from "@/stores/settingsStore";
import { useProgressStore } from "@/stores/progressStore";
import { extractTextFromPDF } from "@/lib/pdf/extractor";
import { hashPDFContent } from "@/lib/pdf/hash";
import { findWordAtPosition } from "@/lib/pdf/position";
import { convertToRSVPWords } from "@/lib/rsvp";
import type { PDFDocument } from "@/types";

interface ResumeDialogData {
  hash: string;
  wordIndex: number;
  pageNumber: number;
  percentComplete: number;
}

export default function Home() {
  const { currentDocument, isFocusMode, isPlaying, setDocument, setRSVPWords, rsvpWords, currentWordIndex, jumpToWord } = useReaderStore();
  const { tabs, addDocument, addTab, setActiveTab } = useDocumentStore();
  const { settings } = useSettingsStore();
  const { getProgress, initializeProgress } = useProgressStore();
  const [uploadError, setUploadError] = useState<string | undefined>();
  const [isUploading, setIsUploading] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [resumeDialog, setResumeDialog] = useState<ResumeDialogData | null>(null);

  const handleFileSelect = useCallback(async (file: File) => {
    setIsUploading(true);
    setUploadError(undefined);
    // #region agent log
    console.log('[DEBUG-C] handleFileSelect called', {fileName:file.name,fileSize:file.size,fileType:file.type});
    fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'page.tsx:30',message:'handleFileSelect called',data:{fileName:file.name,fileSize:file.size,fileType:file.type},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'C'})}).catch(()=>{});
    // #endregion

    try {
      // 1. Create Blob URL for PDF viewer (more stable than ArrayBuffer for workers)
      const blobUrl = URL.createObjectURL(file);
      // #region agent log
      console.log('[DEBUG-C] Blob URL created', {blobUrl});
      fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'page.tsx:38',message:'Blob URL created',data:{blobUrl},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'C'})}).catch(()=>{});
      // #endregion
      setPdfUrl(blobUrl);

      // 2. Hash the PDF content for identification
      const arrayBuffer = await file.arrayBuffer();
      const hash = await hashPDFContent(arrayBuffer);

      // 3. Extract text from PDF
      const { pages, totalWords, pageCount } = await extractTextFromPDF(file);

      // 4. Create PDF document record
      const pdfDocument: PDFDocument = {
        id: hash.slice(0, 16),
        hash,
        filename: file.name,
        pageCount,
        totalWords,
        extractedAt: new Date(),
        isOCR: false,
      };

      // 4. Flatten all words from pages
      const allWords = pages.flatMap(page => page.words);

      // 5. Convert to RSVP words
      const rsvpWords = convertToRSVPWords(allWords, settings.reading.defaultWPM);

      // 6. Set document in reader store
      setDocument(pdfDocument, pages);
      setRSVPWords(rsvpWords);

      // 7. Add to document store and tabs
      addDocument(pdfDocument, pages);
      addTab(pdfDocument);
      setActiveTab(pdfDocument.id);

      // 8. Check for existing progress and initialize if needed
      const existingProgress = getProgress(hash);
      if (existingProgress && existingProgress.currentWordIndex > 0) {
        // Show resume dialog
        setResumeDialog({
          hash,
          wordIndex: existingProgress.currentWordIndex,
          pageNumber: existingProgress.currentPage,
          percentComplete: existingProgress.percentComplete,
        });
      } else {
        // Initialize new progress
        initializeProgress(pdfDocument.id, hash, totalWords, pageCount);
      }

    } catch (error) {
      console.error("PDF processing error:", error);
      setUploadError(
        error instanceof Error ? error.message : "Failed to process PDF"
      );
    } finally {
      setIsUploading(false);
    }
  }, [settings.reading.defaultWPM, setDocument, setRSVPWords, addDocument, addTab, setActiveTab]);

  const handleClearError = useCallback(() => {
    setUploadError(undefined);
  }, []);

  // Handle resume from last position
  const handleResume = useCallback(() => {
    if (resumeDialog) {
      jumpToWord(resumeDialog.wordIndex);
      setResumeDialog(null);
    }
  }, [resumeDialog, jumpToWord]);

  // Handle start from beginning
  const handleStartFresh = useCallback(() => {
    setResumeDialog(null);
    // Already at position 0 by default
  }, []);

  // Handle click on PDF to jump to that position
  const handlePositionClick = useCallback(
    (pageNumber: number, pdfX: number, pdfY: number) => {
      if (rsvpWords.length === 0) return;

      const wordIndex = findWordAtPosition(rsvpWords, pageNumber, pdfX, pdfY);
      if (wordIndex !== null) {
        jumpToWord(wordIndex);
      }
    },
    [rsvpWords, jumpToWord]
  );

  // Get the current line highlight (1-2 lines based on current word's Y position)
  const currentLineHighlight = useMemo(() => {
    if (rsvpWords.length === 0 || currentWordIndex >= rsvpWords.length) {
      return null;
    }
    const currentWord = rsvpWords[currentWordIndex];
    if (!currentWord?.originalWord?.boundingBox) {
      return null;
    }

    const currentY = currentWord.originalWord.boundingBox.y;
    const currentHeight = currentWord.originalWord.boundingBox.height;
    const pageNumber = currentWord.originalWord.pageNumber;

    // Find all words on the same line (within Y tolerance of ~2 line heights)
    const lineToleranceY = currentHeight * 2;
    const lineWords = rsvpWords.filter((w) => {
      if (!w.originalWord?.boundingBox || w.originalWord.pageNumber !== pageNumber) {
        return false;
      }
      const yDiff = Math.abs(w.originalWord.boundingBox.y - currentY);
      return yDiff <= lineToleranceY;
    });

    if (lineWords.length === 0) {
      return null;
    }

    // Calculate bounding box for the line(s) - full page width
    let minY = Infinity;
    let maxY = -Infinity;

    for (const word of lineWords) {
      const box = word.originalWord!.boundingBox;
      minY = Math.min(minY, box.y);
      maxY = Math.max(maxY, box.y + box.height);
    }

    return {
      index: 0,
      startWordIndex: 0,
      endWordIndex: lineWords.length - 1,
      pageNumber,
      text: lineWords.map((w) => w.text).join(" "),
      boundingBox: {
        x: 0, // Start from left edge
        y: minY,
        width: 2000, // Large width to span full page
        height: maxY - minY,
      },
    };
  }, [rsvpWords, currentWordIndex]);

  if (isFocusMode) {
    return <FocusMode />;
  }

  return (
    <main className="flex min-h-screen flex-col bg-background">
      <Header />
      {tabs.length > 0 && <TabBar />}

      <div className="flex-1 flex">
        {!currentDocument ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <PDFUploader
              onFileSelect={handleFileSelect}
              isUploading={isUploading}
              error={uploadError}
              onClearError={handleClearError}
            />
          </div>
        ) : (
          <SplitPanel
            leftPanel={
              <PDFViewer
                pdfUrl={pdfUrl || undefined}
                currentSentence={currentLineHighlight}
                onPositionClick={handlePositionClick}
                isPlaying={isPlaying}
              />
            }
            rightPanel={
              <div className="flex flex-col h-full">
                <div className="flex-1 flex items-center justify-center">
                  <RSVPDisplay />
                </div>
                <RSVPControls />
              </div>
            }
          />
        )}
      </div>

      {/* Resume Dialog */}
      {resumeDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-card border border-border rounded-lg p-6 max-w-md mx-4 shadow-xl">
            <h2 className="text-lg font-semibold mb-2">Resume Reading?</h2>
            <p className="text-muted-foreground mb-4">
              You previously read this document and were {resumeDialog.percentComplete}% complete
              (page {resumeDialog.pageNumber}).
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={handleStartFresh}
                className="px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Start from Beginning
              </button>
              <button
                onClick={handleResume}
                className="px-4 py-2 text-sm font-medium bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
              >
                Resume Reading
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
