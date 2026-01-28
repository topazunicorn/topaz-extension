/**
 * Tests for shared/utils.js
 */

import { generateSecureId, generateUniqueId, generateTimestampId } from '../../shared/utils.js';

describe('generateSecureId', () => {
  test('should generate a hex string of default length (32 characters)', () => {
    const id = generateSecureId();
    expect(id).toHaveLength(32);
    expect(id).toBeValidHexString();
  });

  test('should generate a hex string of specified length', () => {
    const id = generateSecureId(8);
    expect(id).toHaveLength(16); // 8 bytes = 16 hex characters
    expect(id).toBeValidHexString();
  });

  test('should generate unique IDs', () => {
    const id1 = generateSecureId();
    const id2 = generateSecureId();
    expect(id1).not.toBe(id2);
  });

  test('should generate cryptographically random values', () => {
    const ids = new Set();
    // Generate multiple IDs and check they're all unique
    for (let i = 0; i < 100; i++) {
      ids.add(generateSecureId());
    }
    expect(ids.size).toBe(100);
  });
});

describe('generateUniqueId', () => {
  test('should generate ID with default prefix', () => {
    const id = generateUniqueId();
    expect(id).toMatch(/^id-[0-9a-f]{16}$/);
  });

  test('should generate ID with custom prefix', () => {
    const id = generateUniqueId('test');
    expect(id).toMatch(/^test-[0-9a-f]{16}$/);
  });

  test('should generate unique IDs with same prefix', () => {
    const id1 = generateUniqueId('test');
    const id2 = generateUniqueId('test');
    expect(id1).not.toBe(id2);
  });
});

describe('generateTimestampId', () => {
  test('should generate ID with timestamp', () => {
    const id = generateTimestampId();
    expect(id).toMatch(/^\d+-[0-9a-f]{8}$/);
  });

  test('should generate unique IDs', () => {
    const id1 = generateTimestampId();
    const id2 = generateTimestampId();
    expect(id1).not.toBe(id2);
  });

  test('should contain current timestamp', () => {
    const before = Date.now();
    const id = generateTimestampId();
    const after = Date.now();

    const timestamp = parseInt(id.split('-')[0]);
    expect(timestamp).toBeGreaterThanOrEqual(before);
    expect(timestamp).toBeLessThanOrEqual(after);
  });
});
