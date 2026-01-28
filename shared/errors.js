/**
 * Custom error classes for the Topaz extension
 * Provides structured error handling with context
 */

/**
 * Base error class for Topaz extension
 * @class
 * @extends Error
 */
export class TopazError extends Error {
  /**
   * Create a TopazError
   * @param {string} message - Error message
   * @param {Object} [context={}] - Additional context information
   */
  constructor(message, context = {}) {
    super(message);
    this.name = this.constructor.name;
    this.context = context;
    this.timestamp = new Date().toISOString();

    // Maintains proper stack trace for where error was thrown
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  /**
   * Convert error to JSON
   * @returns {Object} JSON representation of error
   */
  toJSON() {
    return {
      name: this.name,
      message: this.message,
      context: this.context,
      timestamp: this.timestamp,
      stack: this.stack,
    };
  }
}

/**
 * Error thrown during grid analysis operations
 * @class
 * @extends TopazError
 */
export class AnalysisError extends TopazError {
  /**
   * @param {string} message - Error message
   * @param {Object} [context={}] - Analysis context (gridId, etc.)
   */
  constructor(message, context = {}) {
    super(message, context);
  }
}

/**
 * Error thrown during grid extraction
 * @class
 * @extends TopazError
 */
export class GridExtractionError extends TopazError {
  /**
   * @param {string} message - Error message
   * @param {Object} [context={}] - Extraction context
   */
  constructor(message, context = {}) {
    super(message, context);
  }
}

/**
 * Error thrown during element hiding operations
 * @class
 * @extends TopazError
 */
export class HidingError extends TopazError {
  /**
   * @param {string} message - Error message
   * @param {Object} [context={}] - Hiding context (elementIds, method, etc.)
   */
  constructor(message, context = {}) {
    super(message, context);
  }
}

/**
 * Error thrown during configuration operations
 * @class
 * @extends TopazError
 */
export class ConfigError extends TopazError {
  /**
   * @param {string} message - Error message
   * @param {Object} [context={}] - Config context
   */
  constructor(message, context = {}) {
    super(message, context);
  }
}

/**
 * Error thrown during Chrome API operations
 * @class
 * @extends TopazError
 */
export class ChromeAPIError extends TopazError {
  /**
   * @param {string} message - Error message
   * @param {Object} [context={}] - Chrome API context
   */
  constructor(message, context = {}) {
    super(message, context);
  }
}

/**
 * Error thrown during fingerprint operations
 * @class
 * @extends TopazError
 */
export class FingerprintError extends TopazError {
  /**
   * @param {string} message - Error message
   * @param {Object} [context={}] - Fingerprint context
   */
  constructor(message, context = {}) {
    super(message, context);
  }
}
