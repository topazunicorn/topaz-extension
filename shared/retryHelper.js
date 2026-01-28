/**
 * Retry helper for network and async operations
 * Provides exponential backoff retry logic
 */

import Logger from './logger.js';

const logger = new Logger('RetryHelper');

/**
 * Retry configuration
 * @typedef {Object} RetryConfig
 * @property {number} [maxAttempts=3] - Maximum retry attempts
 * @property {number} [delay=1000] - Initial delay in milliseconds
 * @property {number} [backoffMultiplier=2] - Backoff multiplier for each retry
 * @property {number} [maxDelay=30000] - Maximum delay between retries
 * @property {Function} [shouldRetry] - Function to determine if error should trigger retry
 */

/**
 * Retry an async operation with exponential backoff
 * @param {Function} operation - Async operation to retry
 * @param {RetryConfig} [config={}] - Retry configuration
 * @returns {Promise<*>} Result of successful operation
 * @throws {Error} Last error if all attempts fail
 * @example
 * const result = await retryWithBackoff(
 *   () => fetch('/api/data'),
 *   { maxAttempts: 3, delay: 1000 }
 * );
 */
export async function retryWithBackoff(operation, config = {}) {
  const {
    maxAttempts = 3,
    delay = 1000,
    backoffMultiplier = 2,
    maxDelay = 30000,
    shouldRetry = () => true,
  } = config;

  let lastError;
  let currentDelay = delay;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      // Check if we should retry this error
      if (!shouldRetry(error)) {
        throw error;
      }

      // If this was the last attempt, throw the error
      if (attempt === maxAttempts) {
        break;
      }

      logger.warn(
        `Attempt ${attempt}/${maxAttempts} failed, retrying in ${currentDelay}ms:`,
        error.message
      );

      // Wait before retrying
      await new Promise((resolve) => setTimeout(resolve, currentDelay));

      // Increase delay for next attempt (exponential backoff)
      currentDelay = Math.min(currentDelay * backoffMultiplier, maxDelay);
    }
  }

  // All attempts failed, throw the last error
  logger.error(`All ${maxAttempts} attempts failed:`, lastError);
  throw lastError;
}

/**
 * Retry an operation with fixed delay between attempts
 * @param {Function} operation - Async operation to retry
 * @param {Object} [config={}] - Configuration
 * @param {number} [config.maxAttempts=3] - Maximum retry attempts
 * @param {number} [config.delay=1000] - Delay in milliseconds
 * @returns {Promise<*>} Result of successful operation
 * @throws {Error} Last error if all attempts fail
 */
export async function retryWithFixedDelay(operation, config = {}) {
  const { maxAttempts = 3, delay = 1000 } = config;

  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (attempt === maxAttempts) {
        break;
      }

      logger.warn(`Attempt ${attempt}/${maxAttempts} failed, retrying in ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

/**
 * Create a retry wrapper for a function
 * @param {Function} fn - Function to wrap with retry logic
 * @param {RetryConfig} [config={}] - Retry configuration
 * @returns {Function} Wrapped function with retry logic
 * @example
 * const fetchWithRetry = createRetryWrapper(
 *   (url) => fetch(url),
 *   { maxAttempts: 3, delay: 1000 }
 * );
 * const response = await fetchWithRetry('/api/data');
 */
export function createRetryWrapper(fn, config = {}) {
  return async function (...args) {
    return retryWithBackoff(() => fn(...args), config);
  };
}

/**
 * Check if an error is network-related (should be retried)
 * @param {Error} error - Error to check
 * @returns {boolean} True if error is network-related
 */
export function isNetworkError(error) {
  const networkErrorMessages = [
    'network',
    'timeout',
    'fetch',
    'abort',
    'ECONNREFUSED',
    'ETIMEDOUT',
  ];

  const errorMessage = error.message.toLowerCase();
  return networkErrorMessages.some((msg) => errorMessage.includes(msg));
}

/**
 * Check if an error should be retried based on HTTP status
 * @param {Error} error - Error to check
 * @returns {boolean} True if error should be retried
 */
export function shouldRetryHttpError(error) {
  // Retry on network errors
  if (isNetworkError(error)) {
    return true;
  }

  // Retry on server errors (5xx) and rate limiting (429)
  if (error.status) {
    return error.status >= 500 || error.status === 429;
  }

  return false;
}

export default {
  retryWithBackoff,
  retryWithFixedDelay,
  createRetryWrapper,
  isNetworkError,
  shouldRetryHttpError,
};
