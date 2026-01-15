import { describe, it, expect } from "vitest";
import {
  tokenize,
  isEquation,
  getPunctuationType,
  hasTrailingPunctuation,
  normalizeWhitespace,
  handleHyphenation,
  extractEquations,
  getWordCount,
  estimateReadingTime,
} from "@/lib/rsvp/tokenizer";

describe("tokenize", () => {
  describe("basic tokenization", () => {
    it("should return empty array for empty string", () => {
      expect(tokenize("")).toEqual([]);
    });

    it("should return empty array for whitespace only", () => {
      expect(tokenize("   ")).toEqual([]);
      expect(tokenize("\n\n")).toEqual([]);
      expect(tokenize("\t\t")).toEqual([]);
    });

    it("should tokenize single word", () => {
      const result = tokenize("hello");
      expect(result).toHaveLength(1);
      expect(result[0].text).toBe("hello");
    });

    it("should tokenize multiple words", () => {
      const result = tokenize("hello world test");
      expect(result).toHaveLength(3);
      expect(result.map((t) => t.text)).toEqual(["hello", "world", "test"]);
    });

    it("should handle multiple spaces between words", () => {
      const result = tokenize("hello    world");
      expect(result).toHaveLength(2);
      expect(result.map((t) => t.text)).toEqual(["hello", "world"]);
    });

    it("should trim leading and trailing whitespace", () => {
      const result = tokenize("   hello world   ");
      expect(result).toHaveLength(2);
      expect(result.map((t) => t.text)).toEqual(["hello", "world"]);
    });
  });

  describe("punctuation handling", () => {
    it("should preserve punctuation attached to words", () => {
      const result = tokenize("Hello, world!");
      expect(result).toHaveLength(2);
      expect(result[0].text).toBe("Hello,");
      expect(result[1].text).toBe("world!");
    });

    it("should detect trailing punctuation", () => {
      const result = tokenize("Hello, world!");
      expect(result[0].hasTrailingPunctuation).toBe(true);
      expect(result[1].hasTrailingPunctuation).toBe(true);
    });

    it("should correctly identify sentence punctuation", () => {
      const result = tokenize("Hello. What? Wow!");
      expect(result[0].punctuationType).toBe("sentence");
      expect(result[1].punctuationType).toBe("sentence");
      expect(result[2].punctuationType).toBe("sentence");
    });

    it("should correctly identify clause punctuation", () => {
      const result = tokenize("First, second; third:");
      expect(result[0].punctuationType).toBe("clause");
      expect(result[1].punctuationType).toBe("clause");
      expect(result[2].punctuationType).toBe("clause");
    });

    it("should correctly identify no punctuation", () => {
      const result = tokenize("hello world");
      expect(result[0].punctuationType).toBe("none");
      expect(result[1].punctuationType).toBe("none");
      expect(result[0].hasTrailingPunctuation).toBe(false);
    });

    it("should handle quotation marks", () => {
      const result = tokenize('"Hello" said he');
      expect(result).toHaveLength(3);
      expect(result[0].text).toBe('"Hello"');
      expect(result[0].hasTrailingPunctuation).toBe(true);
    });

    it("should handle smart quotes", () => {
      const result = tokenize("\u201CHello\u201D world");
      expect(result).toHaveLength(2);
      expect(result[0].text).toBe("\u201CHello\u201D");
    });
  });

  describe("equation detection", () => {
    it("should detect LaTeX inline math with dollar signs", () => {
      const result = tokenize("The formula $x^2$ is important");
      const equationToken = result.find((t) => t.text === "$x^2$");
      expect(equationToken?.isEquation).toBe(true);
    });

    it("should detect LaTeX inline math with parentheses", () => {
      const result = tokenize("The formula \\(x^2\\) is important");
      const equationToken = result.find((t) => t.text === "\\(x^2\\)");
      expect(equationToken?.isEquation).toBe(true);
    });

    it("should detect math functions", () => {
      const result = tokenize("Calculate sin(x) and cos(y)");
      expect(result.find((t) => t.text === "sin(x)")?.isEquation).toBe(true);
      expect(result.find((t) => t.text === "cos(y)")?.isEquation).toBe(true);
    });

    it("should detect equations with equals sign", () => {
      const result = tokenize("We have x=5");
      expect(result.find((t) => t.text === "x=5")?.isEquation).toBe(true);
    });

    it("should not mark regular words as equations", () => {
      const result = tokenize("hello world test");
      result.forEach((token) => {
        expect(token.isEquation).toBe(false);
      });
    });

    it("should respect detectEquations option", () => {
      const result = tokenize("Calculate sin(x)", { detectEquations: false });
      expect(result.find((t) => t.text === "sin(x)")?.isEquation).toBe(false);
    });

    it("should detect mathematical notation with exponents", () => {
      const result = tokenize("The value 2^3 equals eight");
      expect(result.find((t) => t.text === "2^3")?.isEquation).toBe(true);
    });

    it("should detect fractions", () => {
      const result = tokenize("The ratio 3/4 is important");
      expect(result.find((t) => t.text === "3/4")?.isEquation).toBe(true);
    });
  });

  describe("paragraph detection", () => {
    it("should mark first word as paragraph start", () => {
      const result = tokenize("Hello world");
      expect(result[0].isParagraphStart).toBe(true);
      expect(result[1].isParagraphStart).toBe(false);
    });

    it("should detect paragraph breaks with double newlines", () => {
      const result = tokenize("First paragraph.\n\nSecond paragraph.");
      expect(result[0].isParagraphStart).toBe(true); // "First"
      expect(result[1].isParagraphStart).toBe(false); // "paragraph."

      // Find the start of second paragraph
      const secondParagraphStart = result.find(
        (t) => t.text === "Second" && t.isParagraphStart
      );
      expect(secondParagraphStart).toBeDefined();
    });

    it("should handle multiple paragraph breaks", () => {
      const result = tokenize("First.\n\nSecond.\n\nThird.");
      const paragraphStarts = result.filter((t) => t.isParagraphStart);
      expect(paragraphStarts).toHaveLength(3);
    });

    it("should not treat single newlines as paragraph breaks", () => {
      const result = tokenize("First line\nSecond line");
      const paragraphStarts = result.filter((t) => t.isParagraphStart);
      expect(paragraphStarts).toHaveLength(1);
    });

    it("should handle Windows-style line endings", () => {
      const result = tokenize("First.\r\n\r\nSecond.");
      const paragraphStarts = result.filter((t) => t.isParagraphStart);
      expect(paragraphStarts).toHaveLength(2);
    });
  });

  describe("hyphenation handling", () => {
    it("should keep hyphenated words together by default", () => {
      const result = tokenize("self-aware");
      expect(result).toHaveLength(1);
      expect(result[0].text).toBe("self-aware");
    });

    it("should split hyphenated words when option is enabled", () => {
      const result = tokenize("self-aware", { splitHyphens: true });
      expect(result).toHaveLength(2);
      expect(result[0].text).toBe("self");
      expect(result[1].text).toBe("aware");
    });

    it("should handle multiple hyphenated words", () => {
      const result = tokenize("well-known self-aware", { splitHyphens: true });
      expect(result).toHaveLength(4);
      expect(result.map((t) => t.text)).toEqual([
        "well",
        "known",
        "self",
        "aware",
      ]);
    });

    it("should handle em-dashes differently from hyphens", () => {
      const result = tokenize("word\u2014another");
      // Em-dash should be treated as part of the word, not split
      expect(result).toHaveLength(1);
    });
  });

  describe("whitespace normalization", () => {
    it("should handle tabs", () => {
      const result = tokenize("hello\tworld");
      expect(result).toHaveLength(2);
      expect(result.map((t) => t.text)).toEqual(["hello", "world"]);
    });

    it("should handle mixed whitespace", () => {
      const result = tokenize("hello  \t  world");
      expect(result).toHaveLength(2);
    });

    it("should preserve paragraph structure with whitespace", () => {
      const result = tokenize("First.  \n  \n  Second.");
      const paragraphStarts = result.filter((t) => t.isParagraphStart);
      expect(paragraphStarts).toHaveLength(2);
    });
  });
});

describe("isEquation", () => {
  describe("LaTeX patterns", () => {
    it("should detect $...$ inline math", () => {
      expect(isEquation("$x^2$")).toBe(true);
      expect(isEquation("$a+b$")).toBe(true);
      expect(isEquation("$\\frac{1}{2}$")).toBe(true);
    });

    it("should detect \\(...\\) inline math", () => {
      expect(isEquation("\\(x^2\\)")).toBe(true);
      expect(isEquation("\\(a+b\\)")).toBe(true);
    });

    it("should detect $$...$$ display math", () => {
      expect(isEquation("$$x^2$$")).toBe(true);
      expect(isEquation("$$\\sum_{i=1}^n$$")).toBe(true);
    });

    it("should detect \\[...\\] display math", () => {
      expect(isEquation("\\[x^2\\]")).toBe(true);
    });
  });

  describe("math functions", () => {
    it("should detect trigonometric functions", () => {
      expect(isEquation("sin(x)")).toBe(true);
      expect(isEquation("cos(theta)")).toBe(true);
      expect(isEquation("tan(y)")).toBe(true);
    });

    it("should detect logarithmic functions", () => {
      expect(isEquation("log(x)")).toBe(true);
      expect(isEquation("ln(e)")).toBe(true);
    });

    it("should detect other math functions", () => {
      expect(isEquation("sqrt(4)")).toBe(true);
      expect(isEquation("exp(1)")).toBe(true);
      expect(isEquation("lim")).toBe(true);
    });
  });

  describe("mathematical notation", () => {
    it("should detect exponents", () => {
      expect(isEquation("2^3")).toBe(true);
      expect(isEquation("x^{10}")).toBe(true);
    });

    it("should detect fractions", () => {
      expect(isEquation("1/2")).toBe(true);
      expect(isEquation("3/4")).toBe(true);
    });

    it("should detect scientific notation", () => {
      expect(isEquation("1.5e10")).toBe(true);
      expect(isEquation("2.0e-5")).toBe(true);
    });
  });

  describe("equations with equals", () => {
    it("should detect simple equations", () => {
      expect(isEquation("x=5")).toBe(true);
      expect(isEquation("y=mx+b")).toBe(true);
    });

    it("should detect equations with spaces", () => {
      expect(isEquation("x = 5")).toBe(true);
    });
  });

  describe("regular text", () => {
    it("should not detect regular words", () => {
      expect(isEquation("hello")).toBe(false);
      expect(isEquation("world")).toBe(false);
      expect(isEquation("testing")).toBe(false);
    });

    it("should not detect numbers alone", () => {
      expect(isEquation("123")).toBe(false);
      expect(isEquation("456")).toBe(false);
    });

    it("should not detect single operators", () => {
      expect(isEquation("+")).toBe(false);
      expect(isEquation("-")).toBe(false);
    });
  });
});

describe("getPunctuationType", () => {
  it("should return 'sentence' for period", () => {
    expect(getPunctuationType("word.")).toBe("sentence");
  });

  it("should return 'sentence' for question mark", () => {
    expect(getPunctuationType("word?")).toBe("sentence");
  });

  it("should return 'sentence' for exclamation mark", () => {
    expect(getPunctuationType("word!")).toBe("sentence");
  });

  it("should return 'sentence' for multiple sentence punctuation", () => {
    expect(getPunctuationType("word?!")).toBe("sentence");
    expect(getPunctuationType("word...")).toBe("sentence");
  });

  it("should return 'clause' for comma", () => {
    expect(getPunctuationType("word,")).toBe("clause");
  });

  it("should return 'clause' for semicolon", () => {
    expect(getPunctuationType("word;")).toBe("clause");
  });

  it("should return 'clause' for colon", () => {
    expect(getPunctuationType("word:")).toBe("clause");
  });

  it("should return 'none' for no punctuation", () => {
    expect(getPunctuationType("word")).toBe("none");
  });

  it("should return 'none' for only quotes", () => {
    expect(getPunctuationType('word"')).toBe("none");
  });
});

describe("hasTrailingPunctuation", () => {
  it("should return true for sentence punctuation", () => {
    expect(hasTrailingPunctuation("word.")).toBe(true);
    expect(hasTrailingPunctuation("word?")).toBe(true);
    expect(hasTrailingPunctuation("word!")).toBe(true);
  });

  it("should return true for clause punctuation", () => {
    expect(hasTrailingPunctuation("word,")).toBe(true);
    expect(hasTrailingPunctuation("word;")).toBe(true);
    expect(hasTrailingPunctuation("word:")).toBe(true);
  });

  it("should return true for quotes and brackets", () => {
    expect(hasTrailingPunctuation('word"')).toBe(true);
    expect(hasTrailingPunctuation("word)")).toBe(true);
    expect(hasTrailingPunctuation("word]")).toBe(true);
  });

  it("should return false for no punctuation", () => {
    expect(hasTrailingPunctuation("word")).toBe(false);
    expect(hasTrailingPunctuation("hello")).toBe(false);
  });
});

describe("normalizeWhitespace", () => {
  it("should collapse multiple spaces", () => {
    expect(normalizeWhitespace("hello    world")).toBe("hello world");
  });

  it("should replace tabs with spaces", () => {
    expect(normalizeWhitespace("hello\tworld")).toBe("hello world");
  });

  it("should preserve double newlines", () => {
    expect(normalizeWhitespace("first\n\nsecond")).toBe("first\n\nsecond");
  });

  it("should collapse single newlines to spaces", () => {
    expect(normalizeWhitespace("first\nsecond")).toBe("first second");
  });

  it("should trim leading and trailing whitespace", () => {
    expect(normalizeWhitespace("  hello world  ")).toBe("hello world");
  });

  it("should handle Windows line endings", () => {
    expect(normalizeWhitespace("first\r\n\r\nsecond")).toBe("first\n\nsecond");
  });

  it("should handle mixed whitespace in paragraph breaks", () => {
    expect(normalizeWhitespace("first\n  \n  second")).toBe("first\n\nsecond");
  });
});

describe("handleHyphenation", () => {
  it("should return single-element array by default", () => {
    expect(handleHyphenation("self-aware", false)).toEqual(["self-aware"]);
  });

  it("should split hyphenated words when enabled", () => {
    expect(handleHyphenation("self-aware", true)).toEqual(["self", "aware"]);
  });

  it("should handle multiple hyphens", () => {
    expect(handleHyphenation("know-it-all", true)).toEqual([
      "know",
      "it",
      "all",
    ]);
  });

  it("should not split non-hyphenated words", () => {
    expect(handleHyphenation("hello", true)).toEqual(["hello"]);
  });

  it("should not split words with only leading/trailing hyphens", () => {
    // Words with leading/trailing hyphens (not compound words) should not be split
    // because they don't match the pattern \w+-\w+ (word-word)
    expect(handleHyphenation("-hello", true)).toEqual(["-hello"]);
    expect(handleHyphenation("hello-", true)).toEqual(["hello-"]);
  });
});

describe("extractEquations", () => {
  it("should extract inline LaTeX math", () => {
    const result = extractEquations("The formula $x^2$ is important");
    expect(result.equations).toContain("$x^2$");
    expect(result.textWithoutEquations).not.toContain("$x^2$");
  });

  it("should extract display LaTeX math", () => {
    const result = extractEquations("See this: $$y=mx+b$$");
    expect(result.equations).toContain("$$y=mx+b$$");
  });

  it("should extract multiple equations", () => {
    const result = extractEquations("We have $x$ and $y$ and $$z$$");
    expect(result.equations).toHaveLength(3);
  });

  it("should return text without equations", () => {
    const result = extractEquations("The formula $x^2$ is important.");
    expect(result.textWithoutEquations).toBe("The formula is important.");
  });

  it("should handle text without equations", () => {
    const result = extractEquations("Hello world");
    expect(result.equations).toHaveLength(0);
    expect(result.textWithoutEquations).toBe("Hello world");
  });
});

describe("getWordCount", () => {
  it("should count words correctly", () => {
    expect(getWordCount("hello world")).toBe(2);
    expect(getWordCount("one two three four")).toBe(4);
  });

  it("should return 0 for empty string", () => {
    expect(getWordCount("")).toBe(0);
  });

  it("should handle punctuation", () => {
    expect(getWordCount("Hello, world!")).toBe(2);
  });

  it("should handle multiple paragraphs", () => {
    expect(getWordCount("First paragraph.\n\nSecond paragraph.")).toBe(4);
  });
});

describe("estimateReadingTime", () => {
  it("should calculate reading time in seconds", () => {
    // 250 words at 250 WPM = 1 minute = 60 seconds
    const text = Array(250).fill("word").join(" ");
    expect(estimateReadingTime(text, 250)).toBe(60);
  });

  it("should use default WPM of 250", () => {
    const text = Array(250).fill("word").join(" ");
    expect(estimateReadingTime(text)).toBe(60);
  });

  it("should round up to nearest second", () => {
    // 1 word at 250 WPM = 0.24 seconds, should round to 1
    expect(estimateReadingTime("word", 250)).toBe(1);
  });

  it("should handle different WPM values", () => {
    // 500 words at 500 WPM = 1 minute = 60 seconds
    const text = Array(500).fill("word").join(" ");
    expect(estimateReadingTime(text, 500)).toBe(60);
  });

  it("should return 0 for empty text", () => {
    expect(estimateReadingTime("", 250)).toBe(0);
  });
});

describe("edge cases", () => {
  it("should handle very long text", () => {
    const longText = Array(10000).fill("word").join(" ");
    const result = tokenize(longText);
    expect(result).toHaveLength(10000);
  });

  it("should handle Unicode text", () => {
    const result = tokenize("caf\u00E9 na\u00EFve");
    expect(result).toHaveLength(2);
    expect(result[0].text).toBe("caf\u00E9");
    expect(result[1].text).toBe("na\u00EFve");
  });

  it("should handle emoji in text", () => {
    const result = tokenize("hello \uD83D\uDE00 world");
    expect(result).toHaveLength(3);
  });

  it("should handle mixed content", () => {
    const result = tokenize('Hello $x^2$ world! "quoted"');
    expect(result).toHaveLength(4);
    expect(result.find((t) => t.text === "$x^2$")?.isEquation).toBe(true);
    expect(result.find((t) => t.text === "world!")?.punctuationType).toBe(
      "sentence"
    );
  });
});
