/**
 * Secure utility functions for the Topaz extension
 */

/**
 * Generate a cryptographically secure random ID
 * Uses the Web Crypto API for secure random number generation
 * @param {number} length - Length in bytes (default: 16)
 * @returns {string} Secure hexadecimal ID
 * @example
 * const id = generateSecureId(); // Returns a 32-character hex string
 * const shortId = generateSecureId(8); // Returns a 16-character hex string
 */
export function generateSecureId(length = 16) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate a unique identifier with a prefix
 * @param {string} prefix - Prefix for the ID (e.g., 'grid', 'element')
 * @returns {string} Prefixed unique ID
 * @example
 * const gridId = generateUniqueId('grid'); // Returns 'grid-a1b2c3d4...'
 */
export function generateUniqueId(prefix = 'id') {
  return `${prefix}-${generateSecureId(8)}`;
}

/**
 * Generate a timestamp-based unique ID
 * @returns {string} Timestamp-based unique ID
 * @example
 * const timestampId = generateTimestampId(); // Returns '1706392800000-a1b2c3d4'
 */
export function generateTimestampId() {
  return `${Date.now()}-${generateSecureId(4)}`;
}
