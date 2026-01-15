"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { FileText, AlertCircle, Loader2 } from "lucide-react";

export type OCRStatus = "idle" | "initializing" | "processing" | "complete" | "error";

export interface OCRProgressProps {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Callback when modal should close */
  onClose: () => void;
  /** Current OCR status */
  status: OCRStatus;
  /** Progress percentage (0-100) */
  progress: number;
  /** Current page being processed */
  currentPage: number;
  /** Total pages to process */
  totalPages: number;
  /** Optional error message */
  errorMessage?: string;
  /** Callback to cancel OCR processing */
  onCancel?: () => void;
  /** Callback to retry after error */
  onRetry?: () => void;
}

/**
 * Modal dialog showing OCR processing progress for scanned PDFs.
 *
 * Displays:
 * - Current processing status
 * - Progress bar with percentage
 * - Page counter (current/total)
 * - Cancel button during processing
 * - Retry button on error
 */
export function OCRProgress({
  isOpen,
  onClose,
  status,
  progress,
  currentPage,
  totalPages,
  errorMessage,
  onCancel,
  onRetry,
}: OCRProgressProps) {
  const canClose = status === "complete" || status === "error" || status === "idle";

  const getStatusMessage = (): string => {
    switch (status) {
      case "idle":
        return "Waiting to start...";
      case "initializing":
        return "Initializing OCR engine...";
      case "processing":
        return `Processing page ${currentPage} of ${totalPages}...`;
      case "complete":
        return "OCR processing complete!";
      case "error":
        return "OCR processing failed";
      default:
        return "";
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case "idle":
      case "initializing":
      case "processing":
        return <Loader2 className="h-8 w-8 animate-spin text-primary" />;
      case "complete":
        return <FileText className="h-8 w-8 text-green-500" />;
      case "error":
        return <AlertCircle className="h-8 w-8 text-destructive" />;
      default:
        return null;
    }
  };

  const getProgressVariant = (): "default" | "success" | "destructive" => {
    switch (status) {
      case "complete":
        return "success";
      case "error":
        return "destructive";
      default:
        return "default";
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={canClose ? onClose : undefined}>
      <DialogContent
        className="sm:max-w-md"
        onPointerDownOutside={(e) => {
          // Prevent closing while processing
          if (!canClose) {
            e.preventDefault();
          }
        }}
        onEscapeKeyDown={(e) => {
          // Prevent closing while processing
          if (!canClose) {
            e.preventDefault();
          }
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            OCR Processing
          </DialogTitle>
          <DialogDescription>
            Extracting text from scanned PDF pages using optical character
            recognition.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-6">
          {/* Status icon */}
          <div className="flex items-center justify-center">
            {getStatusIcon()}
          </div>

          {/* Status message */}
          <p className="text-sm text-center font-medium">{getStatusMessage()}</p>

          {/* Progress bar */}
          <div className="w-full space-y-2">
            <Progress
              value={progress}
              variant={getProgressVariant()}
              className="h-3"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
          </div>

          {/* Error message */}
          {status === "error" && errorMessage && (
            <p className="text-sm text-destructive text-center">{errorMessage}</p>
          )}

          {/* Action buttons */}
          <div className="flex gap-2">
            {status === "processing" && onCancel && (
              <Button variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
            {status === "error" && onRetry && (
              <Button onClick={onRetry}>Retry</Button>
            )}
            {status === "complete" && (
              <Button onClick={onClose}>Continue</Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
