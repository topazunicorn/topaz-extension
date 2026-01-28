/**
 * Manages AbortController instances for cancellable operations
 * Prevents duplicate or redundant API calls
 */

import Logger from './logger.js';

const logger = new Logger('AbortControllerManager');

/**
 * Manager for AbortController instances
 * @class
 */
export class AbortControllerManager {
  constructor() {
    /**
     * Map of operation keys to AbortController instances
     * @type {Map<string, AbortController>}
     */
    this.controllers = new Map();
  }

  /**
   * Get or create an AbortController for a given key
   * If a controller already exists for the key, it will be aborted and replaced
   * @param {string} key - Unique key for the operation
   * @returns {AbortController} AbortController instance
   * @example
   * const controller = manager.getController('analysis-request');
   * fetch('/api/analyze', { signal: controller.signal });
   */
  getController(key) {
    // If a controller already exists, abort it
    if (this.controllers.has(key)) {
      const existingController = this.controllers.get(key);
      logger.debug(`Aborting existing operation: ${key}`);
      existingController.abort();
    }

    // Create a new controller
    const controller = new AbortController();
    this.controllers.set(key, controller);

    return controller;
  }

  /**
   * Cancel an operation by key
   * @param {string} key - Operation key to cancel
   * @returns {boolean} True if operation was cancelled, false if not found
   */
  cancel(key) {
    if (this.controllers.has(key)) {
      const controller = this.controllers.get(key);
      logger.debug(`Cancelling operation: ${key}`);
      controller.abort();
      this.controllers.delete(key);
      return true;
    }
    return false;
  }

  /**
   * Cancel all operations
   * @returns {number} Number of operations cancelled
   */
  cancelAll() {
    const count = this.controllers.size;
    logger.debug(`Cancelling all ${count} operations`);

    for (const [_key, controller] of this.controllers) {
      controller.abort();
    }

    this.controllers.clear();
    return count;
  }

  /**
   * Remove a controller after operation completes
   * @param {string} key - Operation key to remove
   * @returns {boolean} True if controller was removed, false if not found
   */
  remove(key) {
    return this.controllers.delete(key);
  }

  /**
   * Check if an operation is active
   * @param {string} key - Operation key to check
   * @returns {boolean} True if operation is active
   */
  isActive(key) {
    return this.controllers.has(key);
  }

  /**
   * Get the signal for an operation
   * @param {string} key - Operation key
   * @returns {AbortSignal|null} AbortSignal if operation exists, null otherwise
   */
  getSignal(key) {
    const controller = this.controllers.get(key);
    return controller ? controller.signal : null;
  }

  /**
   * Get count of active operations
   * @returns {number} Number of active operations
   */
  getActiveCount() {
    return this.controllers.size;
  }

  /**
   * Get all active operation keys
   * @returns {string[]} Array of active operation keys
   */
  getActiveKeys() {
    return Array.from(this.controllers.keys());
  }

  /**
   * Execute an operation with automatic abort controller management
   * @param {string} key - Operation key
   * @param {Function} operation - Async operation to execute (receives signal as parameter)
   * @returns {Promise<*>} Result of operation
   * @throws {Error} If operation is aborted or fails
   * @example
   * const result = await manager.execute('fetch-data', async (signal) => {
   *   return fetch('/api/data', { signal });
   * });
   */
  async execute(key, operation) {
    const controller = this.getController(key);

    try {
      const result = await operation(controller.signal);
      this.remove(key);
      return result;
    } catch (error) {
      this.remove(key);

      // Don't log abort errors as errors
      if (error.name === 'AbortError') {
        logger.debug(`Operation aborted: ${key}`);
      }

      throw error;
    }
  }
}

/**
 * Create a fetch wrapper with automatic abort controller
 * @param {AbortControllerManager} manager - AbortControllerManager instance
 * @param {string} key - Operation key
 * @returns {Function} Fetch wrapper function
 * @example
 * const manager = new AbortControllerManager();
 * const fetchData = createFetchWithAbort(manager, 'fetch-data');
 * const response = await fetchData('/api/data', { method: 'GET' });
 */
export function createFetchWithAbort(manager, key) {
  return async (url, options = {}) => {
    return manager.execute(key, async (signal) => {
      const response = await fetch(url, { ...options, signal });
      return response;
    });
  };
}

export default AbortControllerManager;
