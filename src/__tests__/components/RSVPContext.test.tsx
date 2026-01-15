import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RSVPContext } from "@/components/rsvp/RSVPContext";
import { WarmupIndicator } from "@/components/rsvp/WarmupIndicator";

describe("RSVPContext", () => {
  const sampleWords = [
    "The",
    "quick",
    "brown",
    "fox",
    "jumps",
    "over",
    "the",
    "lazy",
    "dog",
  ];

  describe("rendering", () => {
    it("renders without crashing", () => {
      render(<RSVPContext words={sampleWords} currentIndex={4} />);
      expect(screen.getByRole("region")).toBeInTheDocument();
    });

    it("renders nothing when words array is empty", () => {
      const { container } = render(<RSVPContext words={[]} currentIndex={0} />);
      expect(container.firstChild).toBeNull();
    });

    it("displays the current word", () => {
      render(<RSVPContext words={sampleWords} currentIndex={4} />);
      expect(screen.getByText("jumps")).toBeInTheDocument();
    });

    it("displays context words around the current word", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={4} contextRange={2} />
      );
      expect(screen.getByText("brown")).toBeInTheDocument();
      expect(screen.getByText("fox")).toBeInTheDocument();
      expect(screen.getByText("jumps")).toBeInTheDocument();
      expect(screen.getByText("over")).toBeInTheDocument();
      expect(screen.getByText("the")).toBeInTheDocument();
    });
  });

  describe("blur effect", () => {
    it("applies no blur to the current word", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={4} contextRange={2} />
      );
      const currentWord = screen.getByText("jumps");
      expect(currentWord).toHaveStyle({ filter: "none" });
    });

    it("applies increasing blur based on distance", () => {
      render(
        <RSVPContext
          words={sampleWords}
          currentIndex={4}
          contextRange={2}
          blurIntensity={0.8}
        />
      );

      // Distance 1 words should have blur(0.8px)
      const distanceOne = screen.getByText("fox");
      expect(distanceOne).toHaveStyle({ filter: "blur(0.8px)" });

      // Distance 2 words should have blur(1.6px)
      const distanceTwo = screen.getByText("brown");
      expect(distanceTwo).toHaveStyle({ filter: "blur(1.6px)" });
    });

    it("uses custom blur intensity", () => {
      render(
        <RSVPContext
          words={sampleWords}
          currentIndex={4}
          contextRange={2}
          blurIntensity={2}
        />
      );

      const distanceOne = screen.getByText("fox");
      expect(distanceOne).toHaveStyle({ filter: "blur(2px)" });
    });
  });

  describe("opacity effect", () => {
    it("applies full opacity to the current word", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={4} contextRange={2} />
      );
      const currentWord = screen.getByText("jumps");
      expect(currentWord).toHaveStyle({ opacity: "1" });
    });

    it("applies decreasing opacity based on distance", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={4} contextRange={2} />
      );

      // Distance 1 words should have opacity 0.9
      const distanceOne = screen.getByText("fox");
      expect(distanceOne).toHaveStyle({ opacity: "0.9" });

      // Distance 2 words should have opacity 0.8
      const distanceTwo = screen.getByText("brown");
      expect(distanceTwo).toHaveStyle({ opacity: "0.8" });
    });

    it("clamps minimum opacity at 0.1", () => {
      const manyWords = Array(20)
        .fill(null)
        .map((_, i) => `word${i}`);
      render(
        <RSVPContext words={manyWords} currentIndex={10} contextRange={15} />
      );

      // Distance 15 would normally be -0.5, but should be clamped to 0.1
      const farWord = screen.getByText("word0");
      expect(farWord).toHaveStyle({ opacity: "0.1" });
    });
  });

  describe("edge cases", () => {
    it("handles start of document (first word)", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={0} contextRange={3} />
      );

      // Should show first 4 words (index 0 + 3 after)
      expect(screen.getByText("The")).toBeInTheDocument();
      expect(screen.getByText("quick")).toBeInTheDocument();
      expect(screen.getByText("brown")).toBeInTheDocument();
      expect(screen.getByText("fox")).toBeInTheDocument();
    });

    it("handles end of document (last word)", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={8} contextRange={3} />
      );

      // Should show last 4 words
      expect(screen.getByText("over")).toBeInTheDocument();
      expect(screen.getByText("the")).toBeInTheDocument();
      expect(screen.getByText("lazy")).toBeInTheDocument();
      expect(screen.getByText("dog")).toBeInTheDocument();
    });

    it("handles single word array", () => {
      render(<RSVPContext words={["Hello"]} currentIndex={0} />);
      expect(screen.getByText("Hello")).toBeInTheDocument();
    });

    it("handles index out of bounds gracefully", () => {
      render(<RSVPContext words={sampleWords} currentIndex={100} />);
      // Should show words near the end
      expect(screen.getByText("dog")).toBeInTheDocument();
    });
  });

  describe("accessibility", () => {
    it("has proper aria-label for region", () => {
      render(<RSVPContext words={sampleWords} currentIndex={4} />);
      expect(screen.getByRole("region")).toHaveAttribute(
        "aria-label",
        "Reading context"
      );
    });

    it("marks current word with aria-current", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={4} contextRange={2} />
      );
      const currentWord = screen.getByText("jumps");
      expect(currentWord).toHaveAttribute("aria-current", "true");
    });

    it("does not mark context words with aria-current", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={4} contextRange={2} />
      );
      const contextWord = screen.getByText("fox");
      expect(contextWord).not.toHaveAttribute("aria-current");
    });
  });

  describe("data attributes", () => {
    it("includes distance data attribute on each word", () => {
      render(
        <RSVPContext words={sampleWords} currentIndex={4} contextRange={2} />
      );

      const currentWord = screen.getByText("jumps");
      expect(currentWord).toHaveAttribute("data-distance", "0");

      const nearWord = screen.getByText("fox");
      expect(nearWord).toHaveAttribute("data-distance", "1");

      const farWord = screen.getByText("brown");
      expect(farWord).toHaveAttribute("data-distance", "2");
    });
  });
});

describe("WarmupIndicator", () => {
  describe("rendering", () => {
    it("renders without crashing", () => {
      render(
        <WarmupIndicator progress={0.5} currentWPM={150} targetWPM={300} />
      );
      expect(screen.getByRole("region")).toBeInTheDocument();
    });

    it("displays warm-up label", () => {
      render(
        <WarmupIndicator progress={0.5} currentWPM={150} targetWPM={300} />
      );
      expect(screen.getByText("Warming up...")).toBeInTheDocument();
    });

    it("displays percentage complete", () => {
      render(
        <WarmupIndicator progress={0.5} currentWPM={150} targetWPM={300} />
      );
      expect(screen.getByText("50%")).toBeInTheDocument();
    });

    it("displays current WPM", () => {
      render(
        <WarmupIndicator progress={0.5} currentWPM={150} targetWPM={300} />
      );
      expect(screen.getByText("150 WPM")).toBeInTheDocument();
    });

    it("displays target WPM", () => {
      render(
        <WarmupIndicator progress={0.5} currentWPM={150} targetWPM={300} />
      );
      expect(screen.getByText("300 WPM")).toBeInTheDocument();
    });
  });

  describe("progress calculation", () => {
    it("rounds percentage to nearest integer", () => {
      render(
        <WarmupIndicator progress={0.333} currentWPM={100} targetWPM={300} />
      );
      expect(screen.getByText("33%")).toBeInTheDocument();
    });

    it("rounds WPM values", () => {
      render(
        <WarmupIndicator progress={0.5} currentWPM={149.7} targetWPM={300.3} />
      );
      expect(screen.getByText("150 WPM")).toBeInTheDocument();
      expect(screen.getByText("300 WPM")).toBeInTheDocument();
    });

    it("clamps progress at 0", () => {
      render(
        <WarmupIndicator progress={-0.5} currentWPM={0} targetWPM={300} />
      );
      expect(screen.getByText("0%")).toBeInTheDocument();
    });

    it("clamps progress at 100", () => {
      render(
        <WarmupIndicator progress={1.5} currentWPM={400} targetWPM={300} />
      );
      expect(screen.getByText("100%")).toBeInTheDocument();
    });
  });

  describe("accessibility", () => {
    it("has proper aria-label for region", () => {
      render(
        <WarmupIndicator progress={0.5} currentWPM={150} targetWPM={300} />
      );
      expect(screen.getByRole("region")).toHaveAttribute(
        "aria-label",
        "Warm-up progress"
      );
    });

    it("renders progress bar with correct value", () => {
      render(
        <WarmupIndicator progress={0.75} currentWPM={225} targetWPM={300} />
      );
      const progressBar = screen.getByRole("progressbar");
      expect(progressBar).toBeInTheDocument();
      expect(progressBar).toHaveAttribute("aria-valuenow", "75");
    });
  });

  describe("edge cases", () => {
    it("handles zero progress", () => {
      render(<WarmupIndicator progress={0} currentWPM={0} targetWPM={300} />);
      expect(screen.getByText("0%")).toBeInTheDocument();
      expect(screen.getByText("0 WPM")).toBeInTheDocument();
    });

    it("handles complete progress", () => {
      render(<WarmupIndicator progress={1} currentWPM={300} targetWPM={300} />);
      expect(screen.getByText("100%")).toBeInTheDocument();
    });

    it("handles high WPM values", () => {
      render(
        <WarmupIndicator progress={0.5} currentWPM={500} targetWPM={1000} />
      );
      expect(screen.getByText("500 WPM")).toBeInTheDocument();
      expect(screen.getByText("1000 WPM")).toBeInTheDocument();
    });
  });
});
