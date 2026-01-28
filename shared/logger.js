/* eslint-disable no-console */
/**
 * Logging utility for the Topaz extension
 * Provides environment-aware logging with different log levels
 */

const LOG_LEVELS = {
  ERROR: 0,
  WARN: 1,
  INFO: 2,
  DEBUG: 3,
};

class Logger {
  /**
   * Create a new logger instance
   * @param {string} namespace - Logger namespace for identifying log source
   */
  constructor(namespace = 'TOPAZ') {
    this.namespace = namespace;
    // In production, only show warnings and errors
    // In development, show all logs
    this.level = this._isProduction() ? LOG_LEVELS.WARN : LOG_LEVELS.DEBUG;
  }

  /**
   * Check if running in production mode
   * @private
   * @returns {boolean} True if in production
   */
  _isProduction() {
    // Check if we're in a production build
    // For Chrome extensions, we can check if update_url is present in manifest
    // or use a build-time environment variable
    return false; // Default to development for now
  }

  /**
   * Format log message with timestamp and namespace
   * @private
   * @param {string} level - Log level
   * @param {string} message - Log message
   * @returns {string} Formatted message
   */
  _formatMessage(level, message) {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] [${this.namespace}:${level}] ${message}`;
  }

  /**
   * Log an error message
   * @param {string} message - Error message
   * @param {...*} args - Additional arguments to log
   */
  error(message, ...args) {
    if (this.level >= LOG_LEVELS.ERROR) {
      // eslint-disable-next-line no-console
      console.error(this._formatMessage('ERROR', message), ...args);
    }
  }

  /**
   * Log a warning message
   * @param {string} message - Warning message
   * @param {...*} args - Additional arguments to log
   */
  warn(message, ...args) {
    if (this.level >= LOG_LEVELS.WARN) {
      // eslint-disable-next-line no-console
      console.warn(this._formatMessage('WARN', message), ...args);
    }
  }

  /**
   * Log an info message
   * @param {string} message - Info message
   * @param {...*} args - Additional arguments to log
   */
  info(message, ...args) {
    if (this.level >= LOG_LEVELS.INFO) {
      // eslint-disable-next-line no-console
      console.info(this._formatMessage('INFO', message), ...args);
    }
  }

  /**
   * Log a debug message
   * @param {string} message - Debug message
   * @param {...*} args - Additional arguments to log
   */
  debug(message, ...args) {
    if (this.level >= LOG_LEVELS.DEBUG) {
      // eslint-disable-next-line no-console
      console.log(this._formatMessage('DEBUG', message), ...args);
    }
  }

  /**
   * Set the log level
   * @param {string} level - Log level ('ERROR', 'WARN', 'INFO', 'DEBUG')
   */
  setLevel(level) {
    if (LOG_LEVELS[level] !== undefined) {
      this.level = LOG_LEVELS[level];
    } else {
      // eslint-disable-next-line no-console
      console.warn(`Invalid log level: ${level}`);
    }
  }

  /**
   * Create a child logger with a sub-namespace
   * @param {string} subNamespace - Sub-namespace to append
   * @returns {Logger} New logger instance
   */
  createChild(subNamespace) {
    return new Logger(`${this.namespace}:${subNamespace}`);
  }
}

// Export for ES6 modules (background scripts)
export default Logger;

// Also make available globally for content scripts
if (typeof window !== 'undefined') {
  window.TopazLogger = Logger;
}
