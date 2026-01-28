/**
 * Secure utility functions for content scripts
 * This file is loaded before other content scripts and provides global utilities
 */

/**
 * Generate a cryptographically secure random ID
 * Uses the Web Crypto API for secure random number generation
 * @param {number} length - Length in bytes (default: 16)
 * @returns {string} Secure hexadecimal ID
 */
function generateSecureId(length = 16) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Generate a unique identifier with a prefix
 * @param {string} prefix - Prefix for the ID (e.g., 'grid', 'element')
 * @returns {string} Prefixed unique ID
 */
// eslint-disable-next-line no-unused-vars
function generateUniqueId(prefix = 'id') {
  return `${prefix}-${generateSecureId(8)}`;
}

/**
 * Generate a timestamp-based unique ID
 * @returns {string} Timestamp-based unique ID
 */
// eslint-disable-next-line no-unused-vars
function generateTimestampId() {
  return `${Date.now()}-${generateSecureId(4)}`;
}
