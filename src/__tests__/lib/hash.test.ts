import { describe, it, expect } from 'vitest';
import {
  hashPDFContent,
  arrayBufferToHex,
  getShortHash,
  isValidSHA256Hash,
  hashesEqual,
} from '@/lib/pdf/hash';

describe('arrayBufferToHex', () => {
  it('should convert empty ArrayBuffer to empty string', () => {
    const buffer = new ArrayBuffer(0);
    expect(arrayBufferToHex(buffer)).toBe('');
  });

  it('should convert single byte to two hex characters', () => {
    const buffer = new Uint8Array([0xff]).buffer;
    expect(arrayBufferToHex(buffer)).toBe('ff');
  });

  it('should convert multiple bytes to hex string', () => {
    const buffer = new Uint8Array([0xde, 0xad, 0xbe, 0xef]).buffer;
    expect(arrayBufferToHex(buffer)).toBe('deadbeef');
  });

  it('should pad single digit hex values with leading zero', () => {
    const buffer = new Uint8Array([0x00, 0x01, 0x0a, 0x0f]).buffer;
    expect(arrayBufferToHex(buffer)).toBe('00010a0f');
  });

  it('should handle all zero bytes', () => {
    const buffer = new Uint8Array([0x00, 0x00, 0x00, 0x00]).buffer;
    expect(arrayBufferToHex(buffer)).toBe('00000000');
  });

  it('should handle all 0xff bytes', () => {
    const buffer = new Uint8Array([0xff, 0xff, 0xff, 0xff]).buffer;
    expect(arrayBufferToHex(buffer)).toBe('ffffffff');
  });
});

describe('getShortHash', () => {
  it('should return first 8 characters of hash', () => {
    const hash = 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6';
    expect(getShortHash(hash)).toBe('a1b2c3d4');
  });

  it('should return entire string if shorter than 8 characters', () => {
    const hash = 'abc';
    expect(getShortHash(hash)).toBe('abc');
  });

  it('should return exactly 8 characters for 8-char input', () => {
    const hash = '12345678';
    expect(getShortHash(hash)).toBe('12345678');
  });

  it('should return empty string for empty input', () => {
    expect(getShortHash('')).toBe('');
  });

  it('should handle null/undefined gracefully', () => {
    // @ts-expect-error Testing null input
    expect(getShortHash(null)).toBe('');
    // @ts-expect-error Testing undefined input
    expect(getShortHash(undefined)).toBe('');
  });
});

describe('isValidSHA256Hash', () => {
  it('should return true for valid 64-character lowercase hex string', () => {
    const validHash = 'a'.repeat(64);
    expect(isValidSHA256Hash(validHash)).toBe(true);
  });

  it('should return true for valid 64-character uppercase hex string', () => {
    const validHash = 'A'.repeat(64);
    expect(isValidSHA256Hash(validHash)).toBe(true);
  });

  it('should return true for mixed case hex string', () => {
    const validHash = 'aAbBcCdDeEfF0123456789'.repeat(64).slice(0, 64);
    expect(isValidSHA256Hash(validHash)).toBe(true);
  });

  it('should return true for valid hash with all hex digits', () => {
    const validHash = '0123456789abcdef'.repeat(4);
    expect(isValidSHA256Hash(validHash)).toBe(true);
  });

  it('should return false for string shorter than 64 characters', () => {
    const shortHash = 'a'.repeat(63);
    expect(isValidSHA256Hash(shortHash)).toBe(false);
  });

  it('should return false for string longer than 64 characters', () => {
    const longHash = 'a'.repeat(65);
    expect(isValidSHA256Hash(longHash)).toBe(false);
  });

  it('should return false for string with non-hex characters', () => {
    const invalidHash = 'g'.repeat(64);
    expect(isValidSHA256Hash(invalidHash)).toBe(false);
  });

  it('should return false for empty string', () => {
    expect(isValidSHA256Hash('')).toBe(false);
  });

  it('should return false for null/undefined', () => {
    // @ts-expect-error Testing null input
    expect(isValidSHA256Hash(null)).toBe(false);
    // @ts-expect-error Testing undefined input
    expect(isValidSHA256Hash(undefined)).toBe(false);
  });

  it('should return false for string with spaces', () => {
    const hashWithSpaces = 'a'.repeat(32) + ' ' + 'a'.repeat(31);
    expect(isValidSHA256Hash(hashWithSpaces)).toBe(false);
  });
});

describe('hashesEqual', () => {
  it('should return true for identical hashes', () => {
    const hash = 'abc123def456';
    expect(hashesEqual(hash, hash)).toBe(true);
  });

  it('should return true for same hash with different cases', () => {
    expect(hashesEqual('ABC123', 'abc123')).toBe(true);
    expect(hashesEqual('abc123', 'ABC123')).toBe(true);
    expect(hashesEqual('AbC123', 'aBc123')).toBe(true);
  });

  it('should return false for different hashes', () => {
    expect(hashesEqual('abc123', 'xyz789')).toBe(false);
  });

  it('should return false when first hash is empty', () => {
    expect(hashesEqual('', 'abc123')).toBe(false);
  });

  it('should return false when second hash is empty', () => {
    expect(hashesEqual('abc123', '')).toBe(false);
  });

  it('should return false when both hashes are empty', () => {
    expect(hashesEqual('', '')).toBe(false);
  });

  it('should return false for null/undefined inputs', () => {
    // @ts-expect-error Testing null input
    expect(hashesEqual(null, 'abc')).toBe(false);
    // @ts-expect-error Testing null input
    expect(hashesEqual('abc', null)).toBe(false);
    // @ts-expect-error Testing undefined input
    expect(hashesEqual(undefined, 'abc')).toBe(false);
    // @ts-expect-error Testing undefined input
    expect(hashesEqual('abc', undefined)).toBe(false);
  });
});

describe('hashPDFContent', () => {
  it('should hash PDF content and return hex string', async () => {
    const content = new TextEncoder().encode('Hello, PDF World!');
    const hash = await hashPDFContent(content.buffer);

    // SHA-256 produces 64 hex characters
    expect(hash).toHaveLength(64);
    expect(/^[a-f0-9]{64}$/.test(hash)).toBe(true);
  });

  it('should produce consistent hash for same content', async () => {
    const content = new TextEncoder().encode('Consistent content');
    const hash1 = await hashPDFContent(content.buffer);
    const hash2 = await hashPDFContent(content.buffer);

    expect(hash1).toBe(hash2);
  });

  it('should produce different hashes for different content', async () => {
    const content1 = new TextEncoder().encode('Content 1');
    const content2 = new TextEncoder().encode('Content 2');

    const hash1 = await hashPDFContent(content1.buffer);
    const hash2 = await hashPDFContent(content2.buffer);

    expect(hash1).not.toBe(hash2);
  });

  it('should throw error for empty ArrayBuffer', async () => {
    const emptyBuffer = new ArrayBuffer(0);
    await expect(hashPDFContent(emptyBuffer)).rejects.toThrow(
      'Cannot hash empty or invalid ArrayBuffer'
    );
  });

  it('should throw error for null input', async () => {
    // @ts-expect-error Testing null input
    await expect(hashPDFContent(null)).rejects.toThrow(
      'Cannot hash empty or invalid ArrayBuffer'
    );
  });

  it('should throw error for undefined input', async () => {
    // @ts-expect-error Testing undefined input
    await expect(hashPDFContent(undefined)).rejects.toThrow(
      'Cannot hash empty or invalid ArrayBuffer'
    );
  });

  it('should handle large PDF content', async () => {
    // Create 1MB of content
    const largeContent = new Uint8Array(1024 * 1024);
    for (let i = 0; i < largeContent.length; i++) {
      largeContent[i] = i % 256;
    }

    const hash = await hashPDFContent(largeContent.buffer);

    expect(hash).toHaveLength(64);
    expect(/^[a-f0-9]{64}$/.test(hash)).toBe(true);
  });

  it('should produce known hash for known input', async () => {
    // SHA-256 of empty string would be a known value
    // "test" has a known SHA-256 hash
    const content = new TextEncoder().encode('test');
    const hash = await hashPDFContent(content.buffer);

    // Known SHA-256 hash of "test"
    expect(hash).toBe('9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08');
  });

  it('should handle binary PDF content', async () => {
    // Simulate PDF header bytes
    const pdfHeader = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    const hash = await hashPDFContent(pdfHeader.buffer);

    expect(hash).toHaveLength(64);
    expect(/^[a-f0-9]{64}$/.test(hash)).toBe(true);
  });
});
