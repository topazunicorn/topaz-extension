/**
 * Error handling utility for the Topaz extension
 * Provides centralized error handling, logging, and recovery
 */

import Logger from './logger.js';
import { TopazError } from './errors.js';

const logger = new Logger('ErrorHandler');

/**
 * Error handler class for consistent error handling
 * @class
 */
export class ErrorHandler {
  /**
   * Handle an error with various options
   * @param {Error} error - Error to handle
   * @param {Object} [options={}] - Handling options
   * @param {boolean} [options.notify=false] - Whether to notify user
   * @param {boolean} [options.report=true] - Whether to log error
   * @param {Function} [options.fallback=null] - Fallback function to execute
   * @param {string} [options.context=''] - Additional context for error
   * @returns {*} Result of fallback function if provided, otherwise undefined
   */
  static handle(error, options = {}) {
    const { notify = false, report = true, fallback = null, context = '' } = options;

    const errorInfo = {
      message: error.message,
      name: error.name,
      stack: error.stack,
      context: error.context || {},
      additionalContext: context,
    };

    if (report) {
      logger.error(`${context ? `[${context}] ` : ''}${error.message}`, errorInfo);
    }

    if (notify && typeof chrome !== 'undefined' && chrome.runtime) {
      // Send error notification to background for user display
      chrome.runtime
        .sendMessage({
          type: 'ERROR',
          errorMessage: error.message,
          errorType: error.name,
        })
        .catch(() => {
          // Ignore errors when sending error notifications
        });
    }

    if (fallback && typeof fallback === 'function') {
      try {
        return fallback();
      } catch (fallbackError) {
        logger.error('Error in fallback function:', fallbackError);
      }
    }

    return undefined;
  }

  /**
   * Wrap an async function with error handling
   * @param {Function} fn - Async function to wrap
   * @param {Object} [options={}] - Error handling options
   * @returns {Function} Wrapped function
   * @example
   * const safeFetch = ErrorHandler.wrapAsync(fetchData, {
   *   fallback: () => ({ data: [] }),
   *   context: 'Data Fetch'
   * });
   */
  static wrapAsync(fn, options = {}) {
    return async function (...args) {
      try {
        return await fn.apply(this, args);
      } catch (error) {
        return ErrorHandler.handle(error, options);
      }
    };
  }

  /**
   * Wrap a sync function with error handling
   * @param {Function} fn - Function to wrap
   * @param {Object} [options={}] - Error handling options
   * @returns {Function} Wrapped function
   * @example
   * const safeParser = ErrorHandler.wrapSync(parseJSON, {
   *   fallback: () => ({}),
   *   context: 'JSON Parse'
   * });
   */
  static wrapSync(fn, options = {}) {
    return function (...args) {
      try {
        return fn.apply(this, args);
      } catch (error) {
        return ErrorHandler.handle(error, options);
      }
    };
  }

  /**
   * Create a safe version of a function that catches and handles errors
   * @param {Function} fn - Function to make safe
   * @param {*} [defaultValue=null] - Default value to return on error
   * @param {string} [context=''] - Context for error logging
   * @returns {Function} Safe version of function
   */
  static makeSafe(fn, defaultValue = null, context = '') {
    const isAsync = fn.constructor.name === 'AsyncFunction';

    if (isAsync) {
      return ErrorHandler.wrapAsync(fn, {
        fallback: () => defaultValue,
        context,
      });
    } else {
      return ErrorHandler.wrapSync(fn, {
        fallback: () => defaultValue,
        context,
      });
    }
  }

  /**
   * Assert a condition and throw an error if it fails
   * @param {boolean} condition - Condition to assert
   * @param {string} message - Error message if assertion fails
   * @param {typeof TopazError} [ErrorClass=TopazError] - Error class to throw
   * @param {Object} [context={}] - Error context
   * @throws {TopazError} If condition is false
   */
  static assert(condition, message, ErrorClass = TopazError, context = {}) {
    if (!condition) {
      throw new ErrorClass(message, context);
    }
  }

  /**
   * Check if an error is a specific type
   * @param {Error} error - Error to check
   * @param {typeof Error} ErrorClass - Error class to check against
   * @returns {boolean} True if error is instance of ErrorClass
   */
  static isErrorType(error, ErrorClass) {
    return error instanceof ErrorClass;
  }

  /**
   * Safely parse JSON with error handling
   * @param {string} jsonString - JSON string to parse
   * @param {*} [defaultValue=null] - Default value if parsing fails
   * @returns {*} Parsed object or default value
   */
  static safeJSONParse(jsonString, defaultValue = null) {
    try {
      return JSON.parse(jsonString);
    } catch (error) {
      logger.warn('Failed to parse JSON:', error.message);
      return defaultValue;
    }
  }

  /**
   * Safely stringify object to JSON
   * @param {*} obj - Object to stringify
   * @param {string} [defaultValue='{}'] - Default value if stringification fails
   * @returns {string} JSON string or default value
   */
  static safeJSONStringify(obj, defaultValue = '{}') {
    try {
      return JSON.stringify(obj);
    } catch (error) {
      logger.warn('Failed to stringify object:', error.message);
      return defaultValue;
    }
  }
}

export default ErrorHandler;
