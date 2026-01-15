"use client";

import * as React from "react";
import * as pdfjs from "pdfjs-dist";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { PDFControls } from "./PDFControls";
import { PDFHighlighter } from "./PDFHighlighter";
import { cn } from "@/lib/utils/cn";
import type { Sentence } from "@/types/document";
import { Loader2 } from "lucide-react";

// Configure PDF.js worker
if (typeof window !== "undefined") {
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;
  // #region agent log
  console.log('[DEBUG-A] Worker configured', {version:pdfjs.version,workerSrc:pdfjs.GlobalWorkerOptions.workerSrc});
  fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'PDFViewer.tsx:15',message:'Worker configured',data:{version:pdfjs.version,workerSrc:pdfjs.GlobalWorkerOptions.workerSrc},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A'})}).catch((e)=>console.log('[DEBUG] fetch error',e));
  // #endregion
}

export interface PDFViewerProps {
  /** PDF file data (ArrayBuffer or Uint8Array) */
  pdfData?: ArrayBuffer | Uint8Array;
  /** URL to load PDF from */
  pdfUrl?: string;
  /** Initial page to display */
  initialPage?: number;
  /** Initial zoom scale */
  initialScale?: number;
  /** Current sentence/line to highlight */
  currentSentence?: Sentence | null;
  /** Callback when page changes */
  onPageChange?: (page: number) => void;
  /** Callback when document is loaded */
  onDocumentLoad?: (doc: PDFDocumentProxy) => void;
  /** Callback when loading fails */
  onLoadError?: (error: Error) => void;
  /** Callback when user clicks on a position in the PDF */
  onPositionClick?: (pageNumber: number, pdfX: number, pdfY: number) => void;
  /** Whether RSVP reader is currently playing (controls auto page sync) */
  isPlaying?: boolean;
  /** Whether to show controls */
  showControls?: boolean;
  /** Optional additional class names */
  className?: string;
}

interface PageRenderState {
  pageNumber: number;
  rendered: boolean;
  rendering: boolean;
}

/**
 * PDF viewer component using pdfjs-dist.
 *
 * Features:
 * - Canvas-based rendering for high quality display
 * - Zoom controls (50-200%)
 * - Page navigation
 * - Scroll sync with RSVP reading position
 * - Sentence highlighting overlay
 * - Lazy page loading for performance
 */
export function PDFViewer({
  pdfData,
  pdfUrl,
  initialPage = 1,
  initialScale = 1.0,
  currentSentence,
  onPageChange,
  onDocumentLoad,
  onLoadError,
  onPositionClick,
  isPlaying = false,
  showControls = true,
  className,
}: PDFViewerProps) {
  // State
  const [pdfDocument, setPdfDocument] = React.useState<PDFDocumentProxy | null>(
    null
  );
  const [currentPage, setCurrentPage] = React.useState(initialPage);
  const [scale, setScale] = React.useState(initialScale);
  const [pageStates, setPageStates] = React.useState<Map<number, PageRenderState>>(
    new Map()
  );
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [containerDimensions, setContainerDimensions] = React.useState<{
    width: number;
    height: number;
  } | null>(null);

  // Refs
  const containerRef = React.useRef<HTMLDivElement>(null);
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const canvasRefs = React.useRef<Map<number, HTMLCanvasElement>>(new Map());
  const pageRenderTasks = React.useRef<Map<number, pdfjs.RenderTask>>(new Map());
  const pagesRef = React.useRef<Map<number, PDFPageProxy>>(new Map());
  const renderingPagesRef = React.useRef<Set<number>>(new Set()); // Track which pages are currently rendering
  const renderPageRef = React.useRef<(pageNumber: number) => void>(() => {}); // Stable ref for renderPage

  // Load PDF document
  React.useEffect(() => {
    if (!pdfData && !pdfUrl) {
      setPdfDocument(null);
      return;
    }

    let cancelled = false;

    const loadDocument = async () => {
      setIsLoading(true);
      setError(null);
      // #region agent log
      console.log('[DEBUG-C] loadDocument called', {hasPdfData:!!pdfData,hasPdfUrl:!!pdfUrl,pdfUrl:pdfUrl||null});
      fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'PDFViewer.tsx:101',message:'loadDocument called',data:{hasPdfData:!!pdfData,hasPdfUrl:!!pdfUrl,pdfUrl:pdfUrl||null},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'C'})}).catch(()=>{});
      // #endregion

      try {
        const loadingTask = pdfjs.getDocument(
          pdfData ? { data: pdfData } : { url: pdfUrl! }
        );

        const doc = await loadingTask.promise;
        // #region agent log
        console.log('[DEBUG-A,B] Document loaded successfully', {numPages:doc.numPages,cancelled});
        fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'PDFViewer.tsx:112',message:'Document loaded successfully',data:{numPages:doc.numPages,cancelled},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A,B'})}).catch(()=>{});
        // #endregion

        if (cancelled) {
          doc.destroy();
          return;
        }

        setPdfDocument(doc);
        setPageStates(new Map());
        onDocumentLoad?.(doc);
      } catch (err) {
        // #region agent log
        console.log('[DEBUG-A,C] Document load error', {error:err instanceof Error ? err.message : String(err)});
        fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'PDFViewer.tsx:125',message:'Document load error',data:{error:err instanceof Error ? err.message : String(err)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'A,C'})}).catch(()=>{});
        // #endregion
        if (cancelled) return;

        const error =
          err instanceof Error ? err : new Error("Failed to load PDF");
        setError(error.message);
        onLoadError?.(error);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    loadDocument();

    return () => {
      cancelled = true;
    };
  }, [pdfData, pdfUrl, onDocumentLoad, onLoadError]);

  // Cleanup on unmount
  React.useEffect(() => {
    return () => {
      // Cancel all render tasks
      pageRenderTasks.current.forEach((task) => task.cancel());
      pageRenderTasks.current.clear();

      // Clear page refs
      pagesRef.current.clear();

      // Destroy document
      pdfDocument?.destroy();
    };
  }, [pdfDocument]);

  // Track container dimensions for fit to width/page
  React.useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setContainerDimensions({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });

    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, []);

  // Render a single page
  const renderPage = React.useCallback(
    async (pageNumber: number) => {
      // #region agent log
      console.log('[DEBUG-B,D] renderPage called', {pageNumber,hasPdfDoc:!!pdfDocument,hasCanvas:canvasRefs.current.has(pageNumber)});
      fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'PDFViewer.tsx:176',message:'renderPage called',data:{pageNumber,hasPdfDoc:!!pdfDocument,hasCanvas:canvasRefs.current.has(pageNumber)},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'B,D'})}).catch(()=>{});
      // #endregion
      if (!pdfDocument) return;

      const canvas = canvasRefs.current.get(pageNumber);
      if (!canvas) return;

      // Check if already rendering using ref (avoids dependency on pageStates)
      if (renderingPagesRef.current.has(pageNumber)) return;

      // Mark as rendering in ref
      renderingPagesRef.current.add(pageNumber);

      // Update state to rendering
      setPageStates((prev) => {
        const newMap = new Map(prev);
        newMap.set(pageNumber, {
          pageNumber,
          rendered: false,
          rendering: true,
        });
        return newMap;
      });

      try {
        // Cancel any existing render task
        const existingTask = pageRenderTasks.current.get(pageNumber);
        if (existingTask) {
          existingTask.cancel();
          pageRenderTasks.current.delete(pageNumber);
        }

        // Get or fetch page
        let page = pagesRef.current.get(pageNumber);
        if (!page) {
          page = await pdfDocument.getPage(pageNumber);
          pagesRef.current.set(pageNumber, page);
        }

        const viewport = page.getViewport({ scale });

        // Set canvas dimensions
        const context = canvas.getContext("2d");
        // #region agent log
        console.log('[DEBUG-E] Canvas context obtained', {pageNumber,hasContext:!!context,viewportWidth:viewport.width,viewportHeight:viewport.height,scale});
        fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'PDFViewer.tsx:218',message:'Canvas context obtained',data:{pageNumber,hasContext:!!context,viewportWidth:viewport.width,viewportHeight:viewport.height,scale},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'E'})}).catch(()=>{});
        // #endregion
        if (!context) return;

        canvas.height = viewport.height;
        canvas.width = viewport.width;
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        // Render page
        const renderTask = page.render({
          canvasContext: context,
          viewport,
        });

        pageRenderTasks.current.set(pageNumber, renderTask);

        await renderTask.promise;
        // #region agent log
        console.log('[DEBUG-B,E] Page render complete', {pageNumber});
        fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'PDFViewer.tsx:236',message:'Page render complete',data:{pageNumber},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'B,E'})}).catch(()=>{});
        // #endregion

        // Update state to rendered and clear ref
        renderingPagesRef.current.delete(pageNumber);
        setPageStates((prev) => {
          const newMap = new Map(prev);
          newMap.set(pageNumber, {
            pageNumber,
            rendered: true,
            rendering: false,
          });
          return newMap;
        });
      } catch (err) {
        // Ignore cancelled render errors
        if (err instanceof Error && err.message.includes("cancelled")) {
          renderingPagesRef.current.delete(pageNumber);
          return;
        }

        console.error(`Error rendering page ${pageNumber}:`, err);

        renderingPagesRef.current.delete(pageNumber);
        setPageStates((prev) => {
          const newMap = new Map(prev);
          newMap.set(pageNumber, {
            pageNumber,
            rendered: false,
            rendering: false,
          });
          return newMap;
        });
      } finally {
        pageRenderTasks.current.delete(pageNumber);
      }
    },
    [pdfDocument, scale]
  );

  // Keep renderPageRef in sync with renderPage
  React.useEffect(() => {
    renderPageRef.current = renderPage;
  }, [renderPage]);

  // Re-render current page when scale or page changes
  React.useEffect(() => {
    if (!pdfDocument) return;

    // Clear rendered state and force re-render of current page
    renderingPagesRef.current.clear();
    setPageStates(new Map());

    // Small delay to allow canvas ref to be set
    requestAnimationFrame(() => renderPage(currentPage));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale, pdfDocument, currentPage]);

  // Handle page change
  const handlePageChange = React.useCallback(
    (page: number) => {
      if (!pdfDocument) return;

      const validPage = Math.max(1, Math.min(page, pdfDocument.numPages));
      setCurrentPage(validPage);
      onPageChange?.(validPage);
    },
    [pdfDocument, onPageChange]
  );

  // Update current page when sentence changes (only when playing to allow free browsing when paused)
  React.useEffect(() => {
    if (!currentSentence || !pdfDocument || !isPlaying) return;

    const targetPage = currentSentence.pageNumber;

    if (targetPage !== currentPage) {
      setCurrentPage(targetPage);
      onPageChange?.(targetPage);
    }
  }, [currentSentence, currentPage, pdfDocument, onPageChange, isPlaying]);

  // Fit to width
  const handleFitWidth = React.useCallback(async () => {
    if (!pdfDocument || !containerDimensions) return;

    const page = await pdfDocument.getPage(currentPage);
    const viewport = page.getViewport({ scale: 1.0 });
    const newScale = (containerDimensions.width - 48) / viewport.width; // 48px for padding

    setScale(Math.max(0.5, Math.min(2.0, newScale)));
  }, [pdfDocument, currentPage, containerDimensions]);

  // Fit entire page in view
  const handleFitPage = React.useCallback(async () => {
    if (!pdfDocument || !containerDimensions) return;

    const page = await pdfDocument.getPage(currentPage);
    const viewport = page.getViewport({ scale: 1.0 });

    const widthScale = (containerDimensions.width - 48) / viewport.width;
    const heightScale = (containerDimensions.height - 96) / viewport.height; // Extra for controls

    const newScale = Math.min(widthScale, heightScale);
    setScale(Math.max(0.5, Math.min(2.0, newScale)));
  }, [pdfDocument, currentPage, containerDimensions]);

  // Handle click on PDF page to jump to that position
  const handlePageClick = React.useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (!onPositionClick) return;

      const canvas = canvasRefs.current.get(currentPage);
      if (!canvas) return;

      // Get the click position relative to the canvas
      const rect = canvas.getBoundingClientRect();
      const clickX = event.clientX - rect.left;
      const clickY = event.clientY - rect.top;

      // Convert screen coordinates to PDF coordinates by dividing by scale
      const pdfX = clickX / scale;
      const pdfY = clickY / scale;

      onPositionClick(currentPage, pdfX, pdfY);
    },
    [currentPage, scale, onPositionClick]
  );

  // Register canvas ref - uses stable ref to avoid remounting canvases
  const setCanvasRef = React.useCallback(
    (pageNumber: number) => (canvas: HTMLCanvasElement | null) => {
      // #region agent log
      console.log('[DEBUG-B] setCanvasRef called', {pageNumber,hasCanvas:!!canvas});
      fetch('http://127.0.0.1:7242/ingest/48c504a0-184b-4d87-b6da-24d815beb2a8',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'PDFViewer.tsx:352',message:'setCanvasRef called',data:{pageNumber,hasCanvas:!!canvas},timestamp:Date.now(),sessionId:'debug-session',hypothesisId:'B',runId:'post-fix'})}).catch(()=>{});
      // #endregion
      if (canvas) {
        canvasRefs.current.set(pageNumber, canvas);
        renderPageRef.current(pageNumber); // Use ref for stable callback
      } else {
        canvasRefs.current.delete(pageNumber);
      }
    },
    [] // No dependencies - stable callback
  );

  // Render loading state
  if (isLoading) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center h-full gap-4",
          className
        )}
      >
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground">Loading PDF...</p>
      </div>
    );
  }

  // Render error state
  if (error) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center h-full gap-4 text-destructive",
          className
        )}
      >
        <p className="font-medium">Failed to load PDF</p>
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  // Render empty state
  if (!pdfDocument) {
    return (
      <div
        className={cn(
          "flex items-center justify-center h-full text-muted-foreground",
          className
        )}
      >
        <p>No PDF loaded</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={cn("flex flex-col h-full bg-muted", className)}
    >
      {/* Controls */}
      {showControls && (
        <div className="flex-shrink-0 p-2 border-b bg-background">
          <PDFControls
            scale={scale}
            onScaleChange={setScale}
            currentPage={currentPage}
            totalPages={pdfDocument.numPages}
            onPageChange={handlePageChange}
            onFitWidth={handleFitWidth}
            onFitPage={handleFitPage}
          />
        </div>
      )}

      {/* PDF page container - shows only current page */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-auto p-6 flex items-center justify-center"
        role="document"
        aria-label="PDF document"
      >
        <div className="flex flex-col items-center">
          <div
            id={`pdf-page-${currentPage}`}
            className="relative bg-white shadow-lg cursor-pointer"
            onClick={handlePageClick}
            role="button"
            tabIndex={0}
            aria-label="Click on a line to start reading from that position"
          >
            {/* Canvas for PDF rendering */}
            <canvas
              ref={setCanvasRef(currentPage)}
              className="block"
              aria-label={`Page ${currentPage}`}
            />

            {/* Line highlight overlay */}
            {currentSentence && currentSentence.pageNumber === currentPage && (
              <PDFHighlighter
                pageNumber={currentPage}
                sentenceBounds={currentSentence.boundingBox}
                scale={scale}
              />
            )}

            {/* Page number label */}
            <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/50 text-white text-xs rounded">
              Page {currentPage} of {pdfDocument.numPages}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
