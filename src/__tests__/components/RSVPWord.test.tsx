import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RSVPWord } from "@/components/rsvp/RSVPWord";

describe("RSVPWord", () => {
  describe("ORP highlighting position", () => {
    it("should highlight the correct ORP letter for short words (1-5 chars)", () => {
      // For "Hello" (5 chars), ORP index should be 1 (second letter 'e')
      render(<RSVPWord word="Hello" orpIndex={1} />);

      const before = screen.getByTestId("rsvp-word-before");
      const orp = screen.getByTestId("rsvp-word-orp");
      const after = screen.getByTestId("rsvp-word-after");

      expect(before.textContent).toBe("H");
      expect(orp.textContent).toBe("e");
      expect(after.textContent).toBe("llo");
    });

    it("should highlight first letter when orpIndex is 0", () => {
      render(<RSVPWord word="A" orpIndex={0} />);

      const before = screen.getByTestId("rsvp-word-before");
      const orp = screen.getByTestId("rsvp-word-orp");
      const after = screen.getByTestId("rsvp-word-after");

      expect(before.textContent).toBe("");
      expect(orp.textContent).toBe("A");
      expect(after.textContent).toBe("");
    });

    it("should highlight correct ORP for longer words", () => {
      // For "JavaScript" (10 chars), ORP index should be 3 (fourth letter 'a')
      render(<RSVPWord word="JavaScript" orpIndex={3} />);

      const before = screen.getByTestId("rsvp-word-before");
      const orp = screen.getByTestId("rsvp-word-orp");
      const after = screen.getByTestId("rsvp-word-after");

      expect(before.textContent).toBe("Jav");
      expect(orp.textContent).toBe("a");
      expect(after.textContent).toBe("Script");
    });

    it("should handle orpIndex at the end of word", () => {
      render(<RSVPWord word="end" orpIndex={2} />);

      const before = screen.getByTestId("rsvp-word-before");
      const orp = screen.getByTestId("rsvp-word-orp");
      const after = screen.getByTestId("rsvp-word-after");

      expect(before.textContent).toBe("en");
      expect(orp.textContent).toBe("d");
      expect(after.textContent).toBe("");
    });

    it("should clamp orpIndex if it exceeds word length", () => {
      // orpIndex 10 for word "Hi" (2 chars) should clamp to last char
      render(<RSVPWord word="Hi" orpIndex={10} />);

      const orp = screen.getByTestId("rsvp-word-orp");
      // Should highlight last character when index is out of bounds
      expect(orp.textContent).toBe("i");
    });
  });

  describe("color props", () => {
    it("should apply default colors when not specified", () => {
      render(<RSVPWord word="Test" orpIndex={1} />);

      const before = screen.getByTestId("rsvp-word-before");
      const orp = screen.getByTestId("rsvp-word-orp");
      const after = screen.getByTestId("rsvp-word-after");

      // Default textColor is #ffffff
      expect(before).toHaveStyle({ color: "#ffffff" });
      expect(after).toHaveStyle({ color: "#ffffff" });

      // Default orpColor is #ef4444
      expect(orp).toHaveStyle({ color: "#ef4444" });
    });

    it("should apply custom orpColor", () => {
      render(<RSVPWord word="Test" orpIndex={1} orpColor="#00ff00" />);

      const orp = screen.getByTestId("rsvp-word-orp");
      expect(orp).toHaveStyle({ color: "#00ff00" });
    });

    it("should apply custom textColor", () => {
      render(<RSVPWord word="Test" orpIndex={1} textColor="#0000ff" />);

      const before = screen.getByTestId("rsvp-word-before");
      const after = screen.getByTestId("rsvp-word-after");

      expect(before).toHaveStyle({ color: "#0000ff" });
      expect(after).toHaveStyle({ color: "#0000ff" });
    });

    it("should apply both custom colors", () => {
      render(
        <RSVPWord
          word="Word"
          orpIndex={1}
          orpColor="#ff0000"
          textColor="#333333"
        />
      );

      const before = screen.getByTestId("rsvp-word-before");
      const orp = screen.getByTestId("rsvp-word-orp");
      const after = screen.getByTestId("rsvp-word-after");

      expect(before).toHaveStyle({ color: "#333333" });
      expect(orp).toHaveStyle({ color: "#ff0000" });
      expect(after).toHaveStyle({ color: "#333333" });
    });
  });

  describe("font size", () => {
    it("should apply default font size of 48px", () => {
      render(<RSVPWord word="Size" orpIndex={1} />);

      const wordElement = screen.getByTestId("rsvp-word");
      expect(wordElement).toHaveStyle({ fontSize: "48px" });
    });

    it("should apply custom font size", () => {
      render(<RSVPWord word="Size" orpIndex={1} fontSize={72} />);

      const wordElement = screen.getByTestId("rsvp-word");
      expect(wordElement).toHaveStyle({ fontSize: "72px" });
    });

    it("should apply small font size", () => {
      render(<RSVPWord word="Small" orpIndex={1} fontSize={24} />);

      const wordElement = screen.getByTestId("rsvp-word");
      expect(wordElement).toHaveStyle({ fontSize: "24px" });
    });

    it("should apply font size to empty word element", () => {
      render(<RSVPWord word="" orpIndex={0} fontSize={36} />);

      const emptyElement = screen.getByTestId("rsvp-word-empty");
      expect(emptyElement).toHaveStyle({ fontSize: "36px" });
    });
  });

  describe("empty word handling", () => {
    it("should render empty state for empty string", () => {
      render(<RSVPWord word="" orpIndex={0} />);

      const emptyElement = screen.getByTestId("rsvp-word-empty");
      expect(emptyElement).toBeInTheDocument();

      // Should have non-breaking space for layout
      expect(emptyElement.innerHTML).toContain("&nbsp;");
    });

    it("should not render word parts for empty string", () => {
      render(<RSVPWord word="" orpIndex={0} />);

      expect(screen.queryByTestId("rsvp-word")).not.toBeInTheDocument();
      expect(screen.queryByTestId("rsvp-word-before")).not.toBeInTheDocument();
      expect(screen.queryByTestId("rsvp-word-orp")).not.toBeInTheDocument();
      expect(screen.queryByTestId("rsvp-word-after")).not.toBeInTheDocument();
    });

    it("should have proper aria-label for empty word", () => {
      render(<RSVPWord word="" orpIndex={0} />);

      const emptyElement = screen.getByTestId("rsvp-word-empty");
      expect(emptyElement).toHaveAttribute("aria-label", "No word");
    });
  });

  describe("accessibility", () => {
    it("should have aria-label with the full word", () => {
      render(<RSVPWord word="accessibility" orpIndex={2} />);

      const wordElement = screen.getByTestId("rsvp-word");
      expect(wordElement).toHaveAttribute("aria-label", "accessibility");
    });

    it("should use monospace font class", () => {
      render(<RSVPWord word="mono" orpIndex={1} />);

      const wordElement = screen.getByTestId("rsvp-word");
      expect(wordElement).toHaveClass("font-mono");
    });

    it("should have rsvp-word class for styling", () => {
      render(<RSVPWord word="styled" orpIndex={2} />);

      const wordElement = screen.getByTestId("rsvp-word");
      expect(wordElement).toHaveClass("rsvp-word");
    });

    it("should have rsvp-orp class on highlighted letter", () => {
      render(<RSVPWord word="highlight" orpIndex={2} />);

      const orpElement = screen.getByTestId("rsvp-word-orp");
      expect(orpElement).toHaveClass("rsvp-orp");
    });
  });

  describe("special characters", () => {
    it("should handle words with punctuation", () => {
      render(<RSVPWord word="Hello," orpIndex={1} />);

      const wordElement = screen.getByTestId("rsvp-word");
      expect(wordElement).toHaveAttribute("aria-label", "Hello,");

      const after = screen.getByTestId("rsvp-word-after");
      expect(after.textContent).toBe("llo,");
    });

    it("should handle words with numbers", () => {
      render(<RSVPWord word="test123" orpIndex={2} />);

      const before = screen.getByTestId("rsvp-word-before");
      const orp = screen.getByTestId("rsvp-word-orp");
      const after = screen.getByTestId("rsvp-word-after");

      expect(before.textContent).toBe("te");
      expect(orp.textContent).toBe("s");
      expect(after.textContent).toBe("t123");
    });

    it("should handle hyphenated words", () => {
      render(<RSVPWord word="well-known" orpIndex={3} />);

      const before = screen.getByTestId("rsvp-word-before");
      const orp = screen.getByTestId("rsvp-word-orp");
      const after = screen.getByTestId("rsvp-word-after");

      expect(before.textContent).toBe("wel");
      expect(orp.textContent).toBe("l");
      expect(after.textContent).toBe("-known");
    });
  });
});
