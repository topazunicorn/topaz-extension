/**
 * Logger utility for consistent logging across the extension
 */
class Logger {
  constructor(prefix = '🧠 TOPAZ') {
    this.prefix = prefix;
  }

  info(...args) {
    // No-op - debugging disabled
  }

  warn(...args) {
    // No-op - debugging disabled
  }

  error(...args) {
    // No-op - debugging disabled
  }

  debug(...args) {
    // No-op - debugging disabled
  }

  group(label) {
    // No-op - debugging disabled
  }

  groupEnd() {
    // No-op - debugging disabled
  }

  time(label) {
    // No-op - debugging disabled
  }

  timeEnd(label) {
    // No-op - debugging disabled
  }
}

// Create singleton instance
const logger = new Logger(); 