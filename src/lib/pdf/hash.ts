/**
 * PDF Hashing Utilities
 * Provides SHA-256 hashing for PDF content identification and deduplication.
 * Used to identify documents for progress restoration across sessions.
 */

/**
 * Calculate SHA-256 hash of PDF content.
 * Used to identify documents for progress restoration.
 *
 * @param arrayBuffer - The raw PDF file content as an ArrayBuffer
 * @returns Promise resolving to the hex-encoded SHA-256 hash
 * @throws Error if the Web Crypto API is unavailable or hashing fails
 *
 * @example
 * ```typescript
 * const file = await fetch('/document.pdf').then(r => r.arrayBuffer());
 * const hash = await hashPDFContent(file);
 * console.log(hash); // "a1b2c3d4e5f6..."
 * ```
 */
export async function hashPDFContent(arrayBuffer: ArrayBuffer): Promise<string> {
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error('Cannot hash empty or invalid ArrayBuffer');
  }

  // Check for Web Crypto API availability
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    throw new Error(
      'Web Crypto API is not available. Ensure you are running in a secure context (HTTPS).'
    );
  }

  try {
    // Use the Web Crypto API for SHA-256 hashing
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    return arrayBufferToHex(hashBuffer);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    throw new Error(`Failed to hash PDF content: ${message}`);
  }
}

/**
 * Convert an ArrayBuffer to a hexadecimal string.
 *
 * @param buffer - The ArrayBuffer to convert
 * @returns The hexadecimal string representation
 *
 * @example
 * ```typescript
 * const buffer = new Uint8Array([0xde, 0xad, 0xbe, 0xef]).buffer;
 * const hex = arrayBufferToHex(buffer);
 * console.log(hex); // "deadbeef"
 * ```
 */
export function arrayBufferToHex(buffer: ArrayBuffer): string {
  const byteArray = new Uint8Array(buffer);
  const hexParts: string[] = [];

  for (let i = 0; i < byteArray.length; i++) {
    const hex = byteArray[i].toString(16).padStart(2, '0');
    hexParts.push(hex);
  }

  return hexParts.join('');
}

/**
 * Get a shortened version of a hash for display purposes.
 * Returns the first 8 characters of the hash.
 *
 * @param hash - The full hash string
 * @returns The first 8 characters of the hash, or the entire hash if shorter
 *
 * @example
 * ```typescript
 * const fullHash = "a1b2c3d4e5f6g7h8i9j0";
 * const shortHash = getShortHash(fullHash);
 * console.log(shortHash); // "a1b2c3d4"
 * ```
 */
export function getShortHash(hash: string): string {
  if (!hash) {
    return '';
  }
  return hash.slice(0, 8);
}

/**
 * Validate that a string is a valid SHA-256 hash (64 hex characters).
 *
 * @param hash - The string to validate
 * @returns True if the string is a valid SHA-256 hash
 *
 * @example
 * ```typescript
 * isValidSHA256Hash("a".repeat(64)); // true
 * isValidSHA256Hash("invalid"); // false
 * ```
 */
export function isValidSHA256Hash(hash: string): boolean {
  if (!hash || typeof hash !== 'string') {
    return false;
  }
  // SHA-256 produces 256 bits = 32 bytes = 64 hex characters
  return /^[a-f0-9]{64}$/i.test(hash);
}

/**
 * Compare two hashes for equality (case-insensitive).
 *
 * @param hash1 - The first hash to compare
 * @param hash2 - The second hash to compare
 * @returns True if the hashes are equal (case-insensitive)
 *
 * @example
 * ```typescript
 * hashesEqual("ABC123", "abc123"); // true
 * hashesEqual("ABC123", "xyz789"); // false
 * ```
 */
export function hashesEqual(hash1: string, hash2: string): boolean {
  if (!hash1 || !hash2) {
    return false;
  }
  return hash1.toLowerCase() === hash2.toLowerCase();
}
