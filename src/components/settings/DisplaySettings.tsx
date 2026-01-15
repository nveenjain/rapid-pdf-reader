"use client";

import * as React from "react";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useSettingsStore, selectColorScheme } from "@/stores/settingsStore";
import { cn } from "@/lib/utils/cn";
import { Monitor, Moon, Sun, BookOpen } from "lucide-react";
import type { ThemeName } from "@/types";

/**
 * Font family option
 */
interface FontOption {
  value: string;
  label: string;
  sample: string;
}

const FONT_OPTIONS: FontOption[] = [
  { value: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif", label: "System", sample: "Aa" },
  { value: "Inter, sans-serif", label: "Inter", sample: "Aa" },
  { value: "Georgia, serif", label: "Georgia", sample: "Aa" },
  { value: "'Fira Code', monospace", label: "Fira Code", sample: "Aa" },
  { value: "'Open Dyslexic', sans-serif", label: "Open Dyslexic", sample: "Aa" },
];

const PRESET_COLORS = [
  "#ef4444", // Red
  "#f97316", // Orange
  "#eab308", // Yellow
  "#22c55e", // Green
  "#3b82f6", // Blue
  "#8b5cf6", // Purple
  "#ec4899", // Pink
  "#ffffff", // White
];

const TEXT_COLOR_PRESETS = [
  "#ffffff",
  "#f5f5f5",
  "#e5e5e5",
  "#a3a3a3",
  "#737373",
  "#525252",
  "#262626",
  "#0a0a0a",
];

const BACKGROUND_COLOR_PRESETS = [
  "#0a0a0a",
  "#18181b",
  "#1f1f23",
  "#27272a",
  "#fafaf9",
  "#f5f5f4",
  "#e7e5e4",
  "#d6d3d1",
];

/**
 * Display settings panel:
 * - Theme selector (dark/light/system)
 * - ORP color picker
 * - Background color picker
 * - Text color picker
 * - Font family selector
 */
export function DisplaySettings() {
  const {
    settings,
    setTheme,
    setFontFamily,
    updateCustomColors,
  } = useSettingsStore();

  const colorScheme = useSettingsStore(selectColorScheme);
  const currentTheme = settings.display.theme;
  const fontFamily = settings.display.font.family;

  const handleThemeChange = (theme: ThemeName) => {
    setTheme(theme);
  };

  const handleOrpColorChange = (color: string) => {
    updateCustomColors({ orp: color });
    // If not already in custom theme, switch to custom
    if (currentTheme !== "custom") {
      setTheme("custom");
    }
  };

  const handleTextColorChange = (color: string) => {
    updateCustomColors({ text: color });
    if (currentTheme !== "custom") {
      setTheme("custom");
    }
  };

  const handleBackgroundColorChange = (color: string) => {
    updateCustomColors({ background: color });
    if (currentTheme !== "custom") {
      setTheme("custom");
    }
  };

  return (
    <div className="space-y-6">
      {/* Theme Selection */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Theme</Label>
        <div className="grid grid-cols-4 gap-2">
          <ThemeButton
            icon={<Sun className="h-4 w-4" />}
            label="Light"
            isSelected={currentTheme === "light"}
            onClick={() => handleThemeChange("light")}
          />
          <ThemeButton
            icon={<Moon className="h-4 w-4" />}
            label="Dark"
            isSelected={currentTheme === "dark"}
            onClick={() => handleThemeChange("dark")}
          />
          <ThemeButton
            icon={<BookOpen className="h-4 w-4" />}
            label="Sepia"
            isSelected={currentTheme === "sepia"}
            onClick={() => handleThemeChange("sepia")}
          />
          <ThemeButton
            icon={<Monitor className="h-4 w-4" />}
            label="High Contrast"
            isSelected={currentTheme === "high-contrast"}
            onClick={() => handleThemeChange("high-contrast")}
          />
        </div>
      </div>

      {/* ORP Color Picker */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">ORP Highlight Color</Label>
        <p className="text-xs text-muted-foreground">
          The color used to highlight the Optimal Recognition Point.
        </p>
        <ColorPicker
          value={colorScheme.orp}
          onChange={handleOrpColorChange}
          presets={PRESET_COLORS}
        />
      </div>

      {/* Text Color Picker */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Text Color</Label>
        <p className="text-xs text-muted-foreground">
          The color of the displayed text.
        </p>
        <ColorPicker
          value={colorScheme.text}
          onChange={handleTextColorChange}
          presets={TEXT_COLOR_PRESETS}
        />
      </div>

      {/* Background Color Picker */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Background Color</Label>
        <p className="text-xs text-muted-foreground">
          The background color of the reading area.
        </p>
        <ColorPicker
          value={colorScheme.background}
          onChange={handleBackgroundColorChange}
          presets={BACKGROUND_COLOR_PRESETS}
        />
      </div>

      {/* Font Family Selector */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Font Family</Label>
        <p className="text-xs text-muted-foreground">
          Choose a font for comfortable reading.
        </p>
        <div className="grid grid-cols-2 gap-2">
          {FONT_OPTIONS.map((font) => (
            <FontButton
              key={font.value}
              font={font}
              isSelected={fontFamily === font.value}
              onClick={() => setFontFamily(font.value)}
            />
          ))}
        </div>
      </div>

      {/* Preview */}
      <div className="space-y-3 pt-4 border-t">
        <Label className="text-sm font-medium">Preview</Label>
        <div
          className="rounded-lg p-6 flex items-center justify-center min-h-[100px]"
          style={{ backgroundColor: colorScheme.background }}
        >
          <div
            className="text-3xl font-medium"
            style={{ fontFamily }}
          >
            <span style={{ color: colorScheme.text }}>qui</span>
            <span style={{ color: colorScheme.orp }}>c</span>
            <span style={{ color: colorScheme.text }}>k</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Theme selection button component
 */
interface ThemeButtonProps {
  icon: React.ReactNode;
  label: string;
  isSelected: boolean;
  onClick: () => void;
}

function ThemeButton({ icon, label, isSelected, onClick }: ThemeButtonProps) {
  return (
    <Button
      variant={isSelected ? "default" : "outline"}
      className={cn(
        "flex flex-col gap-1 h-auto py-3",
        isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
      )}
      onClick={onClick}
    >
      {icon}
      <span className="text-xs">{label}</span>
    </Button>
  );
}

/**
 * Color picker component with presets and custom input
 */
interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
  presets: string[];
}

function ColorPicker({ value, onChange, presets }: ColorPickerProps) {
  const [inputValue, setInputValue] = React.useState(value);

  // Update input when value changes externally
  React.useEffect(() => {
    setInputValue(value);
  }, [value]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    if (/^#[0-9A-Fa-f]{6}$/.test(newValue)) {
      onChange(newValue);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {presets.map((color) => (
          <button
            key={color}
            type="button"
            className={cn(
              "w-8 h-8 rounded-md border-2 transition-all",
              value.toLowerCase() === color.toLowerCase()
                ? "border-primary ring-2 ring-primary ring-offset-2 ring-offset-background"
                : "border-transparent hover:border-muted-foreground/50"
            )}
            style={{ backgroundColor: color }}
            onClick={() => onChange(color)}
            aria-label={`Select color ${color}`}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <div
          className="w-10 h-10 rounded-md border"
          style={{ backgroundColor: value }}
        />
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-10 w-20 cursor-pointer rounded border-0 bg-transparent"
        />
        <input
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          className="flex-1 h-10 px-3 rounded-md border bg-background text-sm font-mono"
          placeholder="#000000"
        />
      </div>
    </div>
  );
}

/**
 * Font selection button component
 */
interface FontButtonProps {
  font: FontOption;
  isSelected: boolean;
  onClick: () => void;
}

function FontButton({ font, isSelected, onClick }: FontButtonProps) {
  return (
    <Button
      variant={isSelected ? "default" : "outline"}
      className={cn(
        "flex items-center justify-between h-12 px-4",
        isSelected && "ring-2 ring-primary ring-offset-2 ring-offset-background"
      )}
      onClick={onClick}
    >
      <span className="text-sm">{font.label}</span>
      <span
        className="text-lg"
        style={{ fontFamily: font.value }}
      >
        {font.sample}
      </span>
    </Button>
  );
}

export default DisplaySettings;
