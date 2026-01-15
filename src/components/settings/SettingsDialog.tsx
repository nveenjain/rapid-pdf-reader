"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ReadingSettings } from "./ReadingSettings";
import { DisplaySettings } from "./DisplaySettings";
import { KeyboardSettings } from "./KeyboardSettings";
import { Settings, BookOpen, Palette, Keyboard, RotateCcw } from "lucide-react";

/**
 * Settings tab configuration
 */
interface SettingsTab {
  id: string;
  label: string;
  icon: React.ReactNode;
  component: React.ComponentType;
}

const SETTINGS_TABS: SettingsTab[] = [
  {
    id: "reading",
    label: "Reading",
    icon: <BookOpen className="h-4 w-4" />,
    component: ReadingSettings,
  },
  {
    id: "display",
    label: "Display",
    icon: <Palette className="h-4 w-4" />,
    component: DisplaySettings,
  },
  {
    id: "keyboard",
    label: "Shortcuts",
    icon: <Keyboard className="h-4 w-4" />,
    component: KeyboardSettings,
  },
];

/**
 * Props for SettingsDialog
 */
export interface SettingsDialogProps {
  /** Optional trigger element. If not provided, a default button is used. */
  trigger?: React.ReactNode;
  /** Initial tab to show */
  defaultTab?: string;
  /** Callback when settings are changed */
  onSettingsChange?: () => void;
  /** Controlled open state */
  open?: boolean;
  /** Callback when open state changes */
  onOpenChange?: (open: boolean) => void;
}

/**
 * Settings dialog with tabbed sections:
 * - Reading settings
 * - Display settings
 * - Keyboard shortcuts
 */
export function SettingsDialog({
  trigger,
  defaultTab = "reading",
  onSettingsChange,
  open,
  onOpenChange,
}: SettingsDialogProps) {
  const [activeTab, setActiveTab] = React.useState(defaultTab);

  const handleResetSettings = () => {
    // In a real implementation, this would reset to defaults
    if (confirm("Are you sure you want to reset all settings to defaults?")) {
      // Reset logic here
      onSettingsChange?.();
    }
  };

  const dialogContent = (
    <DialogContent className="max-w-2xl max-h-[85vh] p-0 gap-0">
      <DialogHeader className="px-6 py-4 border-b">
        <div className="flex items-center justify-between">
          <div>
            <DialogTitle className="text-lg font-semibold">Settings</DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Customize your reading experience
            </DialogDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={handleResetSettings}
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>
      </DialogHeader>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="flex flex-col flex-1 min-h-0"
      >
        <div className="border-b px-6">
          <TabsList className="h-12 w-full justify-start bg-transparent p-0 gap-4">
            {SETTINGS_TABS.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                className="relative h-12 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-0 pb-3 pt-3 font-medium text-muted-foreground data-[state=active]:text-foreground"
              >
                <span className="flex items-center gap-2">
                  {tab.icon}
                  {tab.label}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <ScrollArea className="flex-1 p-6">
          {SETTINGS_TABS.map((tab) => (
            <TabsContent
              key={tab.id}
              value={tab.id}
              className="m-0 focus-visible:outline-none focus-visible:ring-0"
            >
              <tab.component />
            </TabsContent>
          ))}
        </ScrollArea>
      </Tabs>
    </DialogContent>
  );

  // If controlled, use controlled dialog
  if (typeof open !== "undefined") {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
        {dialogContent}
      </Dialog>
    );
  }

  // Uncontrolled dialog with default trigger
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="icon" aria-label="Open settings">
            <Settings className="h-5 w-5" />
          </Button>
        )}
      </DialogTrigger>
      {dialogContent}
    </Dialog>
  );
}

export default SettingsDialog;
