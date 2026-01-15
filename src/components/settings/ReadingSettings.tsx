"use client";

import * as React from "react";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSettingsStore } from "@/stores/settingsStore";
import type { SmartPauseSettings, WarmupSettings } from "@/types";

/**
 * Reading settings panel:
 * - WPM slider (50-1500)
 * - Context words slider (0-10)
 * - Blur intensity slider (0-2)
 * - Smart pause toggles and multipliers
 * - Warm-up settings
 * - Font size slider
 */
export function ReadingSettings() {
  const { settings, setWPM, setFontSize, setContextOpacity, updateSmartPauseSettings, updateWarmupSettings, setWarmupEnabled, setSmartPauseEnabled } = useSettingsStore();

  const readingSettings = settings.reading;
  const displaySettings = settings.display;
  const smartPause = readingSettings.smartPause;
  const warmup = readingSettings.warmup;

  const handleWPMChange = (value: number[]) => {
    setWPM(value[0]);
  };

  const handleFontSizeChange = (value: number[]) => {
    setFontSize(value[0]);
  };

  const handleContextOpacityChange = (value: number[]) => {
    setContextOpacity(value[0]);
  };

  return (
    <div className="space-y-6">
      {/* WPM Setting */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="wpm-slider" className="text-sm font-medium">
            Reading Speed (WPM)
          </Label>
          <span className="text-sm text-muted-foreground font-mono">
            {readingSettings.defaultWPM} WPM
          </span>
        </div>
        <Slider
          id="wpm-slider"
          min={readingSettings.minWPM}
          max={readingSettings.maxWPM}
          step={readingSettings.wpmStep}
          value={[readingSettings.defaultWPM]}
          onValueChange={handleWPMChange}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">
          Adjust how fast words are displayed. Average reading speed is 250-300 WPM.
        </p>
      </div>

      {/* Font Size Setting */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="font-size-slider" className="text-sm font-medium">
            Font Size
          </Label>
          <span className="text-sm text-muted-foreground font-mono">
            {displaySettings.font.size}px
          </span>
        </div>
        <Slider
          id="font-size-slider"
          min={16}
          max={96}
          step={2}
          value={[displaySettings.font.size]}
          onValueChange={handleFontSizeChange}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">
          Adjust the size of the displayed word.
        </p>
      </div>

      {/* Context Opacity Setting */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label htmlFor="context-opacity-slider" className="text-sm font-medium">
            Context Word Opacity
          </Label>
          <span className="text-sm text-muted-foreground font-mono">
            {Math.round(displaySettings.contextOpacity * 100)}%
          </span>
        </div>
        <Slider
          id="context-opacity-slider"
          min={0}
          max={1}
          step={0.05}
          value={[displaySettings.contextOpacity]}
          onValueChange={handleContextOpacityChange}
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">
          Opacity of surrounding context words (0% = hidden, 100% = fully visible).
        </p>
      </div>

      {/* Smart Pause Section */}
      <div className="space-y-4 pt-4 border-t">
        <h4 className="text-sm font-semibold">Smart Pause Settings</h4>
        <p className="text-xs text-muted-foreground">
          Smart pause automatically adjusts timing based on punctuation and word complexity.
        </p>

        <SmartPauseSettingsPanel
          enabled={smartPause.enabled}
          onEnabledChange={setSmartPauseEnabled}
          longWordMultiplier={smartPause.longWordMultiplier}
          sentenceEndMultiplier={smartPause.sentenceEndMultiplier}
          commaMultiplier={smartPause.commaMultiplier}
          onUpdateSettings={updateSmartPauseSettings}
        />
      </div>

      {/* Warm-up Section */}
      <div className="space-y-4 pt-4 border-t">
        <h4 className="text-sm font-semibold">Warm-up Settings</h4>
        <p className="text-xs text-muted-foreground">
          Warm-up gradually increases speed from a lower starting point to your target WPM.
        </p>

        <WarmupSettingsPanel
          enabled={warmup.enabled}
          onEnabledChange={setWarmupEnabled}
          durationMs={warmup.durationMs}
          startingWPMRatio={warmup.startingWPMRatio}
          targetWPM={readingSettings.defaultWPM}
          onUpdateSettings={updateWarmupSettings}
        />
      </div>
    </div>
  );
}

/**
 * Smart pause configuration sub-component
 */
interface SmartPauseSettingsPanelProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  longWordMultiplier: number;
  sentenceEndMultiplier: number;
  commaMultiplier: number;
  onUpdateSettings: (settings: Partial<SmartPauseSettings>) => void;
}

function SmartPauseSettingsPanel({
  enabled,
  onEnabledChange,
  longWordMultiplier,
  sentenceEndMultiplier,
  commaMultiplier,
  onUpdateSettings,
}: SmartPauseSettingsPanelProps) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="smart-pause-toggle" className="text-sm font-medium">
          Enable Smart Pause
        </Label>
        <Switch
          id="smart-pause-toggle"
          checked={enabled}
          onCheckedChange={onEnabledChange}
        />
      </div>

      {enabled && (
        <div className="space-y-4 pl-4 border-l-2 border-muted">
          {/* Long Word Multiplier */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Long Word Pause</Label>
              <span className="text-sm text-muted-foreground font-mono">
                {longWordMultiplier.toFixed(1)}x
              </span>
            </div>
            <Slider
              min={1.0}
              max={3.0}
              step={0.1}
              value={[longWordMultiplier]}
              onValueChange={(v) => onUpdateSettings({ longWordMultiplier: v[0] })}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Extra time for words longer than 8 characters.
            </p>
          </div>

          {/* Sentence End Multiplier */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Sentence End Pause</Label>
              <span className="text-sm text-muted-foreground font-mono">
                {sentenceEndMultiplier.toFixed(1)}x
              </span>
            </div>
            <Slider
              min={1.0}
              max={4.0}
              step={0.1}
              value={[sentenceEndMultiplier]}
              onValueChange={(v) => onUpdateSettings({ sentenceEndMultiplier: v[0] })}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Extra time at the end of sentences (. ! ?).
            </p>
          </div>

          {/* Comma Multiplier */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Comma Pause</Label>
              <span className="text-sm text-muted-foreground font-mono">
                {commaMultiplier.toFixed(1)}x
              </span>
            </div>
            <Slider
              min={1.0}
              max={2.5}
              step={0.1}
              value={[commaMultiplier]}
              onValueChange={(v) => onUpdateSettings({ commaMultiplier: v[0] })}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Extra time for words followed by commas.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Warm-up configuration sub-component
 */
interface WarmupSettingsPanelProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  durationMs: number;
  startingWPMRatio: number;
  targetWPM: number;
  onUpdateSettings: (settings: Partial<WarmupSettings>) => void;
}

function WarmupSettingsPanel({
  enabled,
  onEnabledChange,
  durationMs,
  startingWPMRatio,
  targetWPM,
  onUpdateSettings,
}: WarmupSettingsPanelProps) {
  const durationSeconds = Math.round(durationMs / 1000);
  const startWPM = Math.round(targetWPM * startingWPMRatio);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label htmlFor="warmup-toggle" className="text-sm font-medium">
          Enable Warm-up
        </Label>
        <Switch
          id="warmup-toggle"
          checked={enabled}
          onCheckedChange={onEnabledChange}
        />
      </div>

      {enabled && (
        <div className="space-y-4 pl-4 border-l-2 border-muted">
          {/* Warm-up Duration */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Warm-up Duration</Label>
              <span className="text-sm text-muted-foreground font-mono">
                {durationSeconds}s
              </span>
            </div>
            <Slider
              min={5000}
              max={120000}
              step={5000}
              value={[durationMs]}
              onValueChange={(v) => onUpdateSettings({ durationMs: v[0] })}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              How long the warm-up period lasts.
            </p>
          </div>

          {/* Starting Speed Ratio */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm">Starting Speed</Label>
              <span className="text-sm text-muted-foreground font-mono">
                {Math.round(startingWPMRatio * 100)}% ({startWPM} WPM)
              </span>
            </div>
            <Slider
              min={0.2}
              max={0.9}
              step={0.05}
              value={[startingWPMRatio]}
              onValueChange={(v) => onUpdateSettings({ startingWPMRatio: v[0] })}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Percentage of target WPM to start with during warm-up.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ReadingSettings;
