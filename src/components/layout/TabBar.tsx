"use client";

import * as React from "react";
import { cn } from "@/lib/utils/cn";
import { useDocumentStore } from "@/stores/documentStore";
import { Tab } from "./Tab";
import { ChevronLeft, ChevronRight } from "lucide-react";

const MAX_TABS = 10;

/**
 * Tab bar for multiple open documents.
 * - Up to 10 tabs
 * - Horizontal scroll on overflow
 * - Close button on each tab
 * - Active tab indicator
 */
export function TabBar() {
  const { tabs, activeTabId, setActiveTab, removeTab } = useDocumentStore();
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = React.useState(false);
  const [canScrollRight, setCanScrollRight] = React.useState(false);

  // Check scroll state
  const updateScrollState = React.useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    setCanScrollLeft(container.scrollLeft > 0);
    setCanScrollRight(
      container.scrollLeft < container.scrollWidth - container.clientWidth - 1
    );
  }, []);

  // Update scroll state on mount and when tabs change
  React.useEffect(() => {
    updateScrollState();

    const container = scrollContainerRef.current;
    if (!container) return;

    container.addEventListener("scroll", updateScrollState);

    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(container);

    return () => {
      container.removeEventListener("scroll", updateScrollState);
      resizeObserver.disconnect();
    };
  }, [tabs.length, updateScrollState]);

  // Scroll to active tab when it changes
  React.useEffect(() => {
    if (!activeTabId || !scrollContainerRef.current) return;

    const container = scrollContainerRef.current;
    const activeTab = container.querySelector(`[data-hash="${activeTabId}"]`);

    if (activeTab) {
      activeTab.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "nearest" });
    }
  }, [activeTabId]);

  const scrollLeft = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollBy({ left: -200, behavior: "smooth" });
  };

  const scrollRight = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    container.scrollBy({ left: 200, behavior: "smooth" });
  };

  // Handle keyboard navigation between tabs
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (tabs.length === 0) return;

    const currentIndex = tabs.findIndex((tab) => tab.id === activeTabId);

    if (e.key === "ArrowLeft" && currentIndex > 0) {
      e.preventDefault();
      setActiveTab(tabs[currentIndex - 1].id);
    } else if (e.key === "ArrowRight" && currentIndex < tabs.length - 1) {
      e.preventDefault();
      setActiveTab(tabs[currentIndex + 1].id);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveTab(tabs[0].id);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveTab(tabs[tabs.length - 1].id);
    }
  };

  if (tabs.length === 0) {
    return (
      <div className="flex items-center h-10 bg-muted/30 border-b border-border px-4">
        <span className="text-sm text-muted-foreground">No documents open</span>
      </div>
    );
  }

  const isAtMaxTabs = tabs.length >= MAX_TABS;

  return (
    <div className="flex items-center h-10 bg-muted/30 border-b border-border">
      {/* Scroll left button */}
      {canScrollLeft && (
        <button
          onClick={scrollLeft}
          className={cn(
            "flex-shrink-0 p-1.5 hover:bg-accent transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          )}
          aria-label="Scroll tabs left"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      {/* Tabs container */}
      <div
        ref={scrollContainerRef}
        role="tablist"
        aria-label="Open documents"
        onKeyDown={handleKeyDown}
        className={cn(
          "flex-1 flex items-stretch overflow-x-auto scrollbar-none",
          "scroll-smooth"
        )}
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {tabs.map((tab) => (
          <Tab
            key={tab.id}
            hash={tab.id}
            title={tab.name}
            isActive={tab.id === activeTabId}
            onClick={() => setActiveTab(tab.id)}
            onClose={() => removeTab(tab.id)}
          />
        ))}
      </div>

      {/* Scroll right button */}
      {canScrollRight && (
        <button
          onClick={scrollRight}
          className={cn(
            "flex-shrink-0 p-1.5 hover:bg-accent transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          )}
          aria-label="Scroll tabs right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}

      {/* Tab count indicator when at max */}
      {isAtMaxTabs && (
        <div
          className="flex-shrink-0 px-2 py-1 text-xs text-muted-foreground border-l border-border"
          title={`Maximum ${MAX_TABS} tabs allowed`}
        >
          {tabs.length}/{MAX_TABS}
        </div>
      )}
    </div>
  );
}
