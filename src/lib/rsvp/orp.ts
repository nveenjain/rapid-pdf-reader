/**
 * ORP (Optimal Recognition Point) Calculation Module
 *
 * The Optimal Recognition Point is the character position where the eye naturally
 * focuses when reading a word. Research suggests this is approximately 30% from
 * the start of the word, which allows for optimal word recognition in RSVP
 * (Rapid Serial Visual Presentation) reading systems.
 */

/**
 * Calculate the Optimal Recognition Point index for a word.
 * ORP is positioned approximately 30% from the word's start.
 *
 * Word Length | ORP Position (0-indexed)
 * 1 char      | 0
 * 2-3 chars   | 1
 * 4-5 chars   | 1
 * 6-9 chars   | 2
 * 10-13 chars | 3
 * 14+ chars   | floor(length * 0.3)
 *
 * @param word - The word to calculate ORP for (should be stripped of punctuation for accurate calculation)
 * @returns The 0-indexed position of the ORP character
 */
export function calculateORP(word: string): number {
  const length = word.length;

  if (length === 0) {
    return 0;
  }

  if (length === 1) {
    return 0;
  }

  if (length <= 3) {
    return 1;
  }

  if (length <= 5) {
    return 1;
  }

  if (length <= 9) {
    return 2;
  }

  if (length <= 13) {
    return 3;
  }

  // For words 14+ characters, use 30% rule
  return Math.floor(length * 0.3);
}

/**
 * Regular expression to match leading punctuation characters
 * Includes common punctuation that may appear at the start of words:
 * - Quotation marks (single, double, smart quotes)
 * - Parentheses, brackets, braces
 * - Dashes and hyphens
 * - Other opening punctuation
 */
const LEADING_PUNCTUATION_REGEX = /^[\s"'"\u2018\u2019\u201C\u201D\u00AB\u00BB(\[{<\-\u2013\u2014`\u00A1\u00BF]+/;

/**
 * Regular expression to match trailing punctuation characters
 * Includes common punctuation that may appear at the end of words:
 * - Sentence-ending punctuation (. ! ?)
 * - Clause punctuation (, ; :)
 * - Quotation marks
 * - Parentheses, brackets, braces
 * - Dashes and ellipsis
 */
const TRAILING_PUNCTUATION_REGEX = /[\s"'"\u2018\u2019\u201C\u201D\u00AB\u00BB)\]}>.,;:!?\-\u2013\u2014\u2026]+$/;

/**
 * Get the count of leading punctuation characters in a word
 *
 * @param word - The word to analyze
 * @returns The number of leading punctuation characters
 */
export function getLeadingPunctuationCount(word: string): number {
  const match = word.match(LEADING_PUNCTUATION_REGEX);
  return match ? match[0].length : 0;
}

/**
 * Get the count of trailing punctuation characters in a word
 *
 * @param word - The word to analyze
 * @returns The number of trailing punctuation characters
 */
export function getTrailingPunctuationCount(word: string): number {
  const match = word.match(TRAILING_PUNCTUATION_REGEX);
  return match ? match[0].length : 0;
}

/**
 * Strip punctuation from a word and return the core word
 *
 * @param word - The word to strip
 * @returns The word with leading and trailing punctuation removed
 */
export function stripPunctuation(word: string): string {
  return word
    .replace(LEADING_PUNCTUATION_REGEX, "")
    .replace(TRAILING_PUNCTUATION_REGEX, "");
}

/**
 * Get the actual ORP index accounting for leading punctuation.
 * This function calculates the ORP position for the core word and then
 * adjusts it to account for any leading punctuation characters.
 *
 * For example:
 * - "hello" -> ORP at index 1 (the 'e')
 * - "(hello" -> ORP at index 2 (the 'e', accounting for '(')
 * - "\"hello" -> ORP at index 2 (the 'e', accounting for '"')
 *
 * @param word - The word to calculate actual ORP for (may include punctuation)
 * @returns The 0-indexed position of the ORP character in the full word
 */
export function getActualORPIndex(word: string): number {
  if (!word || word.length === 0) {
    return 0;
  }

  const leadingPunctuationCount = getLeadingPunctuationCount(word);
  const coreWord = stripPunctuation(word);

  if (coreWord.length === 0) {
    // Word is all punctuation, return middle position
    return Math.floor(word.length / 2);
  }

  const coreORP = calculateORP(coreWord);
  return leadingPunctuationCount + coreORP;
}

/**
 * Split a word into three parts based on the ORP:
 * - before: characters before the ORP
 * - orp: the ORP character
 * - after: characters after the ORP
 *
 * This is useful for RSVP displays that highlight the ORP character
 *
 * @param word - The word to split
 * @returns An object with before, orp, and after strings
 */
export function splitWordAtORP(word: string): {
  before: string;
  orp: string;
  after: string;
} {
  if (!word || word.length === 0) {
    return { before: "", orp: "", after: "" };
  }

  const orpIndex = getActualORPIndex(word);

  // Ensure ORP index is within bounds
  const safeOrpIndex = Math.min(orpIndex, word.length - 1);

  return {
    before: word.substring(0, safeOrpIndex),
    orp: word.charAt(safeOrpIndex),
    after: word.substring(safeOrpIndex + 1),
  };
}
