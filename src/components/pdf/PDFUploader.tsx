"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Upload, FileText, AlertCircle, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Maximum file size in bytes (50MB) */
const MAX_FILE_SIZE = 50 * 1024 * 1024;

/** Accepted file types */
const ACCEPTED_TYPES = ["application/pdf"];

export interface PDFUploaderProps {
  /** Callback when a valid PDF file is selected */
  onFileSelect: (file: File) => void;
  /** Whether upload is in progress */
  isUploading?: boolean;
  /** Upload progress percentage (0-100) */
  uploadProgress?: number;
  /** Error message to display */
  error?: string;
  /** Clear the current error */
  onClearError?: () => void;
  /** Optional additional class names */
  className?: string;
  /** Whether the uploader is disabled */
  disabled?: boolean;
}

type DragState = "idle" | "over" | "invalid";

/**
 * PDF upload zone with drag-and-drop support.
 *
 * Features:
 * - Drag-and-drop file upload
 * - Click to browse files
 * - Accepts .pdf files only
 * - Shows upload progress
 * - Validates file size (max 50MB)
 * - Visual feedback for drag states
 */
export function PDFUploader({
  onFileSelect,
  isUploading = false,
  uploadProgress = 0,
  error,
  onClearError,
  className,
  disabled = false,
}: PDFUploaderProps) {
  const [dragState, setDragState] = React.useState<DragState>("idle");
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dropZoneRef = React.useRef<HTMLDivElement>(null);

  // Track drag enter/leave properly with a counter
  const dragCounterRef = React.useRef(0);

  const validateFile = React.useCallback(
    (file: File): string | null => {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        return "Please select a PDF file";
      }
      if (file.size > MAX_FILE_SIZE) {
        const sizeMB = Math.round(file.size / (1024 * 1024));
        return `File too large (${sizeMB}MB). Maximum size is 50MB`;
      }
      return null;
    },
    []
  );

  const handleFile = React.useCallback(
    (file: File) => {
      const validationError = validateFile(file);
      if (validationError) {
        // Show error but don't set file
        if (onClearError) {
          // Clear any existing error first, then it will be set by parent
        }
        return validationError;
      }

      setSelectedFile(file);
      onFileSelect(file);
      return null;
    },
    [validateFile, onFileSelect, onClearError]
  );

  const handleDragEnter = React.useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      if (disabled || isUploading) return;

      dragCounterRef.current += 1;

      // Check if any of the dragged items is a PDF
      const items = Array.from(e.dataTransfer.items);
      const hasPDF = items.some(
        (item) => item.kind === "file" && item.type === "application/pdf"
      );
      const hasFile = items.some((item) => item.kind === "file");

      if (hasPDF) {
        setDragState("over");
      } else if (hasFile) {
        setDragState("invalid");
      }
    },
    [disabled, isUploading]
  );

  const handleDragLeave = React.useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      dragCounterRef.current -= 1;

      if (dragCounterRef.current === 0) {
        setDragState("idle");
      }
    },
    []
  );

  const handleDragOver = React.useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
    },
    []
  );

  const handleDrop = React.useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();

      dragCounterRef.current = 0;
      setDragState("idle");

      if (disabled || isUploading) return;

      const files = Array.from(e.dataTransfer.files);
      const pdfFile = files.find((file) => file.type === "application/pdf");

      if (pdfFile) {
        handleFile(pdfFile);
      }
    },
    [disabled, isUploading, handleFile]
  );

  const handleClick = React.useCallback(() => {
    if (disabled || isUploading) return;
    inputRef.current?.click();
  }, [disabled, isUploading]);

  const handleInputChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleFile(file);
      }
      // Reset input so the same file can be selected again
      e.target.value = "";
    },
    [handleFile]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleClick();
      }
    },
    [handleClick]
  );

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isActive = dragState === "over";
  const isInvalid = dragState === "invalid";

  return (
    <div className={cn("w-full", className)}>
      <div
        ref={dropZoneRef}
        role="button"
        tabIndex={disabled || isUploading ? -1 : 0}
        aria-label="Upload PDF file"
        aria-disabled={disabled || isUploading}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={cn(
          "relative flex flex-col items-center justify-center gap-4 p-8 border-2 border-dashed rounded-lg transition-all duration-200 cursor-pointer",
          "hover:border-primary/50 hover:bg-accent/50",
          isActive && "border-primary bg-accent",
          isInvalid && "border-destructive bg-destructive/10",
          (disabled || isUploading) &&
            "cursor-not-allowed opacity-50 hover:border-border hover:bg-transparent",
          error && "border-destructive"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleInputChange}
          className="hidden"
          disabled={disabled || isUploading}
          aria-hidden="true"
        />

        {/* Upload state */}
        {isUploading ? (
          <div className="flex flex-col items-center gap-4 w-full max-w-xs">
            <FileText className="h-12 w-12 text-primary animate-pulse" />
            <div className="w-full space-y-2">
              <Progress value={uploadProgress} size="sm" />
              <p className="text-sm text-center text-muted-foreground">
                Uploading... {Math.round(uploadProgress)}%
              </p>
            </div>
            {selectedFile && (
              <p className="text-xs text-muted-foreground truncate max-w-full">
                {selectedFile.name}
              </p>
            )}
          </div>
        ) : (
          <>
            {/* Icon */}
            <div
              className={cn(
                "flex items-center justify-center w-16 h-16 rounded-full bg-accent",
                isActive && "bg-primary/10",
                isInvalid && "bg-destructive/10"
              )}
            >
              {isInvalid ? (
                <AlertCircle className="h-8 w-8 text-destructive" />
              ) : (
                <Upload
                  className={cn(
                    "h-8 w-8 text-muted-foreground",
                    isActive && "text-primary"
                  )}
                />
              )}
            </div>

            {/* Text */}
            <div className="text-center space-y-1">
              {isActive ? (
                <p className="text-lg font-medium text-primary">
                  Drop your PDF here
                </p>
              ) : isInvalid ? (
                <p className="text-lg font-medium text-destructive">
                  Only PDF files are accepted
                </p>
              ) : (
                <>
                  <p className="text-lg font-medium">
                    Drop your PDF here, or{" "}
                    <span className="text-primary">browse</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    PDF files up to 50MB
                  </p>
                </>
              )}
            </div>

            {/* Selected file preview */}
            {selectedFile && !error && (
              <div className="flex items-center gap-2 px-3 py-2 bg-accent rounded-md">
                <FileText className="h-4 w-4 text-primary" />
                <span className="text-sm truncate max-w-[200px]">
                  {selectedFile.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  ({formatFileSize(selectedFile.size)})
                </span>
              </div>
            )}
          </>
        )}
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center gap-2 mt-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
          <AlertCircle className="h-4 w-4 text-destructive flex-shrink-0" />
          <p className="text-sm text-destructive flex-1">{error}</p>
          {onClearError && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={onClearError}
              aria-label="Clear error"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
