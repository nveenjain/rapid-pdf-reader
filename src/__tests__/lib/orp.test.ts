import { describe, it, expect } from "vitest";
import {
  calculateORP,
  getActualORPIndex,
  getLeadingPunctuationCount,
  getTrailingPunctuationCount,
  stripPunctuation,
  splitWordAtORP,
} from "@/lib/rsvp/orp";

describe("calculateORP", () => {
  describe("word length rules", () => {
    it("should return 0 for empty string", () => {
      expect(calculateORP("")).toBe(0);
    });

    it("should return 0 for 1-character words", () => {
      expect(calculateORP("a")).toBe(0);
      expect(calculateORP("I")).toBe(0);
      expect(calculateORP("x")).toBe(0);
    });

    it("should return 1 for 2-character words", () => {
      expect(calculateORP("hi")).toBe(1);
      expect(calculateORP("go")).toBe(1);
      expect(calculateORP("an")).toBe(1);
    });

    it("should return 1 for 3-character words", () => {
      expect(calculateORP("the")).toBe(1);
      expect(calculateORP("cat")).toBe(1);
      expect(calculateORP("run")).toBe(1);
    });

    it("should return 1 for 4-character words", () => {
      expect(calculateORP("word")).toBe(1);
      expect(calculateORP("test")).toBe(1);
      expect(calculateORP("book")).toBe(1);
    });

    it("should return 1 for 5-character words", () => {
      expect(calculateORP("hello")).toBe(1);
      expect(calculateORP("world")).toBe(1);
      expect(calculateORP("speed")).toBe(1);
    });

    it("should return 2 for 6-character words", () => {
      expect(calculateORP("sample")).toBe(2);
      expect(calculateORP("reader")).toBe(2);
      expect(calculateORP("visual")).toBe(2);
    });

    it("should return 2 for 7-character words", () => {
      expect(calculateORP("reading")).toBe(2);
      expect(calculateORP("optimal")).toBe(2);
      expect(calculateORP("testing")).toBe(2);
    });

    it("should return 2 for 8-character words", () => {
      expect(calculateORP("document")).toBe(2);
      expect(calculateORP("position")).toBe(2);
      expect(calculateORP("alphabet")).toBe(2);
    });

    it("should return 2 for 9-character words", () => {
      expect(calculateORP("algorithm")).toBe(2);
      expect(calculateORP("recognize")).toBe(2);
      expect(calculateORP("calculate")).toBe(2);
    });

    it("should return 3 for 10-character words", () => {
      expect(calculateORP("understand")).toBe(3);
      expect(calculateORP("remarkable")).toBe(3);
      expect(calculateORP("javascript")).toBe(3);
    });

    it("should return 3 for 11-character words", () => {
      expect(calculateORP("recognition")).toBe(3);
      expect(calculateORP("programming")).toBe(3);
      expect(calculateORP("development")).toBe(3);
    });

    it("should return 3 for 12-character words", () => {
      expect(calculateORP("presentation")).toBe(3);
      expect(calculateORP("optimization")).toBe(3);
      expect(calculateORP("applications")).toBe(3);
    });

    it("should return 3 for 13-character words", () => {
      expect(calculateORP("understanding")).toBe(3);
      expect(calculateORP("configuration")).toBe(3);
      expect(calculateORP("documentation")).toBe(3);
    });

    it("should return floor(length * 0.3) for 14-character words", () => {
      // 14 * 0.3 = 4.2 -> 4
      expect(calculateORP("administration")).toBe(4);
      expect(calculateORP("implementation")).toBe(4);
    });

    it("should return floor(length * 0.3) for 15-character words", () => {
      // 15 * 0.3 = 4.5 -> 4
      expect(calculateORP("representations")).toBe(4);
      expect(calculateORP("acknowledgement")).toBe(4);
    });

    it("should return floor(length * 0.3) for 16-character words", () => {
      // 16 * 0.3 = 4.8 -> 4
      expect(calculateORP("characterization")).toBe(4);
    });

    it("should return floor(length * 0.3) for 17-character words", () => {
      // 17 * 0.3 = 5.1 -> 5
      expect(calculateORP("misunderstanding1")).toBe(5);
    });

    it("should return floor(length * 0.3) for 20-character words", () => {
      // 20 * 0.3 = 6 -> 6
      expect(calculateORP("internationalization")).toBe(6);
    });

    it("should return floor(length * 0.3) for very long words (25+ chars)", () => {
      // 25 * 0.3 = 7.5 -> 7
      const longWord = "supercalifragilisticexpi"; // 24 chars
      expect(calculateORP(longWord)).toBe(7); // 24 * 0.3 = 7.2 -> 7
    });
  });

  describe("consistency check", () => {
    it("should always return non-negative values", () => {
      for (let i = 0; i <= 30; i++) {
        const word = "a".repeat(i);
        expect(calculateORP(word)).toBeGreaterThanOrEqual(0);
      }
    });

    it("should return values less than word length", () => {
      for (let i = 1; i <= 30; i++) {
        const word = "a".repeat(i);
        expect(calculateORP(word)).toBeLessThan(i);
      }
    });
  });
});

describe("getLeadingPunctuationCount", () => {
  it("should return 0 for words without leading punctuation", () => {
    expect(getLeadingPunctuationCount("hello")).toBe(0);
    expect(getLeadingPunctuationCount("world")).toBe(0);
    expect(getLeadingPunctuationCount("test123")).toBe(0);
  });

  it("should count single leading punctuation", () => {
    expect(getLeadingPunctuationCount('"hello')).toBe(1);
    expect(getLeadingPunctuationCount("'world")).toBe(1);
    expect(getLeadingPunctuationCount("(test")).toBe(1);
    expect(getLeadingPunctuationCount("[array")).toBe(1);
    expect(getLeadingPunctuationCount("{object")).toBe(1);
  });

  it("should count multiple leading punctuation", () => {
    expect(getLeadingPunctuationCount('"\'hello')).toBe(2);
    expect(getLeadingPunctuationCount("([test")).toBe(2);
    expect(getLeadingPunctuationCount('("quote')).toBe(2);
  });

  it("should handle smart quotes", () => {
    expect(getLeadingPunctuationCount("\u201Chello")).toBe(1); // "
    expect(getLeadingPunctuationCount("\u2018world")).toBe(1); // '
  });

  it("should handle em dashes and en dashes", () => {
    expect(getLeadingPunctuationCount("\u2014word")).toBe(1); // em dash
    expect(getLeadingPunctuationCount("\u2013word")).toBe(1); // en dash
    expect(getLeadingPunctuationCount("-word")).toBe(1);
  });

  it("should return word length for all-punctuation strings", () => {
    expect(getLeadingPunctuationCount('"')).toBe(1);
    expect(getLeadingPunctuationCount('("')).toBe(2);
  });
});

describe("getTrailingPunctuationCount", () => {
  it("should return 0 for words without trailing punctuation", () => {
    expect(getTrailingPunctuationCount("hello")).toBe(0);
    expect(getTrailingPunctuationCount("world")).toBe(0);
  });

  it("should count sentence-ending punctuation", () => {
    expect(getTrailingPunctuationCount("hello.")).toBe(1);
    expect(getTrailingPunctuationCount("what?")).toBe(1);
    expect(getTrailingPunctuationCount("wow!")).toBe(1);
  });

  it("should count clause punctuation", () => {
    expect(getTrailingPunctuationCount("hello,")).toBe(1);
    expect(getTrailingPunctuationCount("here:")).toBe(1);
    expect(getTrailingPunctuationCount("done;")).toBe(1);
  });

  it("should count multiple trailing punctuation", () => {
    expect(getTrailingPunctuationCount("really?!")).toBe(2);
    expect(getTrailingPunctuationCount("wait...")).toBe(3);
    expect(getTrailingPunctuationCount('said,"')).toBe(2);
  });

  it("should handle closing brackets and quotes", () => {
    expect(getTrailingPunctuationCount("test)")).toBe(1);
    expect(getTrailingPunctuationCount("array]")).toBe(1);
    expect(getTrailingPunctuationCount("object}")).toBe(1);
    expect(getTrailingPunctuationCount('quote"')).toBe(1);
  });

  it("should handle smart quotes", () => {
    expect(getTrailingPunctuationCount("hello\u201D")).toBe(1); // "
    expect(getTrailingPunctuationCount("world\u2019")).toBe(1); // '
  });

  it("should handle ellipsis", () => {
    expect(getTrailingPunctuationCount("waiting\u2026")).toBe(1); // …
  });
});

describe("stripPunctuation", () => {
  it("should return word unchanged if no punctuation", () => {
    expect(stripPunctuation("hello")).toBe("hello");
    expect(stripPunctuation("world")).toBe("world");
  });

  it("should strip leading punctuation", () => {
    expect(stripPunctuation('"hello')).toBe("hello");
    expect(stripPunctuation("(test")).toBe("test");
    expect(stripPunctuation('("quote')).toBe("quote");
  });

  it("should strip trailing punctuation", () => {
    expect(stripPunctuation("hello.")).toBe("hello");
    expect(stripPunctuation("test,")).toBe("test");
    expect(stripPunctuation("what?!")).toBe("what");
  });

  it("should strip both leading and trailing punctuation", () => {
    expect(stripPunctuation('"hello"')).toBe("hello");
    expect(stripPunctuation("(test)")).toBe("test");
    expect(stripPunctuation("'quoted,'")).toBe("quoted");
  });

  it("should handle complex punctuation", () => {
    expect(stripPunctuation('"(hello),"')).toBe("hello");
    expect(stripPunctuation("'[test]!")).toBe("test");
  });

  it("should return empty string for all-punctuation input", () => {
    expect(stripPunctuation('",.')).toBe("");
    expect(stripPunctuation("()")).toBe("");
  });
});

describe("getActualORPIndex", () => {
  it("should return 0 for empty string", () => {
    expect(getActualORPIndex("")).toBe(0);
  });

  it("should return correct ORP for words without punctuation", () => {
    expect(getActualORPIndex("a")).toBe(0); // 1 char -> 0
    expect(getActualORPIndex("hi")).toBe(1); // 2 chars -> 1
    expect(getActualORPIndex("the")).toBe(1); // 3 chars -> 1
    expect(getActualORPIndex("hello")).toBe(1); // 5 chars -> 1
    expect(getActualORPIndex("reading")).toBe(2); // 7 chars -> 2
  });

  it("should adjust ORP for leading punctuation", () => {
    // "hello" has ORP at index 1, so "hello should have ORP at index 2
    expect(getActualORPIndex('"hello')).toBe(2);
    // (test has ORP at index 1 (for "test"), so actual is 2
    expect(getActualORPIndex("(test")).toBe(2);
    // ("quote has ORP at index 1 (for "quote"), so actual is 3
    expect(getActualORPIndex('("quote')).toBe(3);
  });

  it("should not be affected by trailing punctuation", () => {
    // "hello." core is "hello" with ORP at 1
    expect(getActualORPIndex("hello.")).toBe(1);
    expect(getActualORPIndex("test,")).toBe(1);
    expect(getActualORPIndex("what?!")).toBe(1);
  });

  it("should handle both leading and trailing punctuation", () => {
    // "hello" core is "hello" with ORP at 1, leading " adds 1 = index 2
    expect(getActualORPIndex('"hello"')).toBe(2);
    expect(getActualORPIndex("(test)")).toBe(2);
    expect(getActualORPIndex("'reading!'")).toBe(3); // reading ORP is 2, + 1 for '
  });

  it("should handle all-punctuation words", () => {
    // All punctuation -> return middle
    expect(getActualORPIndex('",.')).toBe(1); // floor(3/2) = 1
    expect(getActualORPIndex("()")).toBe(1); // floor(2/2) = 1
    expect(getActualORPIndex('"')).toBe(0); // floor(1/2) = 0
  });

  it("should handle smart quotes", () => {
    expect(getActualORPIndex("\u201Chello\u201D")).toBe(2); // "hello" with smart quotes
  });
});

describe("splitWordAtORP", () => {
  it("should return empty parts for empty string", () => {
    expect(splitWordAtORP("")).toEqual({ before: "", orp: "", after: "" });
  });

  it("should split single character correctly", () => {
    expect(splitWordAtORP("a")).toEqual({ before: "", orp: "a", after: "" });
  });

  it("should split short words correctly", () => {
    expect(splitWordAtORP("hi")).toEqual({ before: "h", orp: "i", after: "" });
    expect(splitWordAtORP("the")).toEqual({
      before: "t",
      orp: "h",
      after: "e",
    });
  });

  it("should split medium words correctly", () => {
    // "hello" has ORP at index 1
    expect(splitWordAtORP("hello")).toEqual({
      before: "h",
      orp: "e",
      after: "llo",
    });

    // "reading" has ORP at index 2
    expect(splitWordAtORP("reading")).toEqual({
      before: "re",
      orp: "a",
      after: "ding",
    });
  });

  it("should split long words correctly", () => {
    // "understanding" (13 chars) has ORP at index 3
    expect(splitWordAtORP("understanding")).toEqual({
      before: "und",
      orp: "e",
      after: "rstanding",
    });
  });

  it("should handle words with leading punctuation", () => {
    // "hello has ORP at index 2 (1 for quote + 1 for core word)
    expect(splitWordAtORP('"hello')).toEqual({
      before: '"h',
      orp: "e",
      after: "llo",
    });
  });

  it("should handle words with trailing punctuation", () => {
    // "hello." has ORP at index 1
    expect(splitWordAtORP("hello.")).toEqual({
      before: "h",
      orp: "e",
      after: "llo.",
    });
  });

  it("should handle words with both leading and trailing punctuation", () => {
    // "(hello)" has ORP at index 2
    expect(splitWordAtORP("(hello)")).toEqual({
      before: "(h",
      orp: "e",
      after: "llo)",
    });
  });
});

describe("edge cases", () => {
  it("should handle null-like inputs gracefully", () => {
    expect(getActualORPIndex("")).toBe(0);
    expect(splitWordAtORP("")).toEqual({ before: "", orp: "", after: "" });
  });

  it("should handle Unicode characters", () => {
    expect(calculateORP("caf\u00E9")).toBe(1); // café, 4 chars
    expect(calculateORP("na\u00EFve")).toBe(1); // naïve, 5 chars
  });

  it("should handle numbers", () => {
    expect(calculateORP("123")).toBe(1);
    expect(calculateORP("1234567890")).toBe(3);
  });

  it("should handle mixed content", () => {
    expect(calculateORP("test123")).toBe(2); // 7 chars
    expect(calculateORP("abc123xyz")).toBe(2); // 9 chars
  });

  it("should handle whitespace in input (unusual case)", () => {
    // Whitespace is included in length calculation
    expect(calculateORP("ab cd")).toBe(1); // 5 chars including space
  });
});
