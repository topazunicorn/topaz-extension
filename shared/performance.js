/**
 * Performance monitoring utility for the Topaz extension
 * Tracks operation timings and helps identify bottlenecks
 */

import Logger from './logger.js';

const logger = new Logger('Performance');

/**
 * Performance monitor for tracking operation timings
 * @class
 */
export class PerformanceMonitor {
  constructor() {
    /**
     * Map of timing labels to start times
     * @type {Map<string, number>}
     */
    this.timings = new Map();

    /**
     * Map of labels to timing history
     * @type {Map<string, number[]>}
     */
    this.history = new Map();

    /**
     * Threshold for logging slow operations (ms)
     * @type {number}
     */
    this.slowThreshold = 100;
  }

  /**
   * Start timing an operation
   * @param {string} label - Unique label for the operation
   * @returns {void}
   * @example
   * monitor.start('grid-detection');
   */
  start(label) {
    this.timings.set(label, performance.now());
  }

  /**
   * End timing an operation and optionally log the result
   * @param {string} label - Label of the operation to end
   * @param {boolean} [log=true] - Whether to log the timing
   * @returns {number} Duration in milliseconds
   * @example
   * const duration = monitor.end('grid-detection');
   */
  end(label, log = true) {
    const startTime = this.timings.get(label);

    if (!startTime) {
      logger.warn(`No timing found for label: ${label}`);
      return 0;
    }

    const duration = performance.now() - startTime;
    this.timings.delete(label);

    // Store in history
    if (!this.history.has(label)) {
      this.history.set(label, []);
    }
    this.history.get(label).push(duration);

    // Keep only last 10 measurements
    const hist = this.history.get(label);
    if (hist.length > 10) {
      hist.shift();
    }

    // Log if enabled and exceeds threshold
    if (log && duration > this.slowThreshold) {
      logger.debug(`[PERF] ${label}: ${duration.toFixed(2)}ms`);
    }

    return duration;
  }

  /**
   * Measure the execution time of a function
   * @param {string} label - Label for the measurement
   * @param {Function} fn - Function to measure
   * @returns {Promise<*>|*} Result of the function
   * @example
   * const result = await monitor.measure('fetch-data', () => fetchData());
   */
  async measure(label, fn) {
    this.start(label);
    try {
      const result = await fn();
      return result;
    } finally {
      this.end(label);
    }
  }

  /**
   * Measure sync function execution time
   * @param {string} label - Label for the measurement
   * @param {Function} fn - Sync function to measure
   * @returns {*} Result of the function
   */
  measureSync(label, fn) {
    this.start(label);
    try {
      return fn();
    } finally {
      this.end(label);
    }
  }

  /**
   * Get statistics for a label
   * @param {string} label - Label to get statistics for
   * @returns {Object|null} Statistics object or null if no data
   * @property {number} count - Number of measurements
   * @property {number} avg - Average duration
   * @property {number} min - Minimum duration
   * @property {number} max - Maximum duration
   * @property {number} last - Last recorded duration
   */
  getStats(label) {
    const hist = this.history.get(label);

    if (!hist || hist.length === 0) {
      return null;
    }

    const sum = hist.reduce((a, b) => a + b, 0);
    const avg = sum / hist.length;
    const min = Math.min(...hist);
    const max = Math.max(...hist);
    const last = hist[hist.length - 1];

    return {
      count: hist.length,
      avg: parseFloat(avg.toFixed(2)),
      min: parseFloat(min.toFixed(2)),
      max: parseFloat(max.toFixed(2)),
      last: parseFloat(last.toFixed(2)),
    };
  }

  /**
   * Get all statistics
   * @returns {Object<string, Object>} Map of labels to statistics
   */
  getAllStats() {
    const stats = {};
    for (const label of this.history.keys()) {
      stats[label] = this.getStats(label);
    }
    return stats;
  }

  /**
   * Log statistics for a label
   * @param {string} label - Label to log statistics for
   */
  logStats(label) {
    const stats = this.getStats(label);
    if (stats) {
      logger.info(
        `[PERF STATS] ${label}: avg=${stats.avg}ms, min=${stats.min}ms, max=${stats.max}ms, count=${stats.count}`
      );
    }
  }

  /**
   * Log all statistics
   */
  logAllStats() {
    logger.info('[PERF STATS] All operation statistics:');
    for (const label of this.history.keys()) {
      this.logStats(label);
    }
  }

  /**
   * Clear all timing data
   */
  clear() {
    this.timings.clear();
    this.history.clear();
  }

  /**
   * Clear timing data for a specific label
   * @param {string} label - Label to clear
   */
  clearLabel(label) {
    this.timings.delete(label);
    this.history.delete(label);
  }

  /**
   * Set the threshold for logging slow operations
   * @param {number} threshold - Threshold in milliseconds
   */
  setSlowThreshold(threshold) {
    this.slowThreshold = threshold;
  }

  /**
   * Mark a point in time for later comparison
   * @param {string} mark - Mark name
   */
  mark(mark) {
    if (typeof performance.mark === 'function') {
      performance.mark(mark);
    }
  }

  /**
   * Measure between two marks
   * @param {string} name - Measurement name
   * @param {string} startMark - Start mark name
   * @param {string} endMark - End mark name
   * @returns {number} Duration in milliseconds
   */
  measureBetween(name, startMark, endMark) {
    if (typeof performance.measure === 'function') {
      try {
        performance.measure(name, startMark, endMark);
        const entries = performance.getEntriesByName(name);
        if (entries.length > 0) {
          const duration = entries[0].duration;
          logger.debug(`[PERF] ${name}: ${duration.toFixed(2)}ms`);
          return duration;
        }
      } catch (error) {
        logger.warn(`Failed to measure between marks: ${error.message}`);
      }
    }
    return 0;
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

export default PerformanceMonitor;
