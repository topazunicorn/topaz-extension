/**
 * Logger utility for background scripts
 */
class Logger {
  constructor(module) {
    this.module = module;
    this.enabled = true;
    this.logLevel = 'info'; // 'debug', 'info', 'warn', 'error'
  }

  _shouldLog(level) {
    const levels = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    return this.enabled && messageLevelIndex >= currentLevelIndex;
  }

  _format(level, message, ...args) {
    const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
    const prefix = `[${timestamp}] [${this.module}] ${level.toUpperCase()}:`;
    return [prefix, message, ...args];
  }

  debug(message, ...args) {
    if (this._shouldLog('debug')) {
      // console.log(...this._format('debug', message, ...args));
    }
  }

  info(message, ...args) {
    if (this._shouldLog('info')) {
      // console.log(...this._format('info', message, ...args));
    }
  }

  warn(message, ...args) {
    if (this._shouldLog('warn')) {
      // console.warn(...this._format('warn', message, ...args));
    }
  }

  error(message, ...args) {
    if (this._shouldLog('error')) {
      // console.error(...this._format('error', message, ...args));
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  setLogLevel(level) {
    this.logLevel = level;
  }
}

// Factory function to create loggers
function createLogger(module) {
  return new Logger(module);
}

// Global logger configuration
const LoggerConfig = {
  setGlobalLogLevel(level) {
    // This would be used to set log level for all loggers
    // In a real implementation, we'd track all created loggers
    // console.log(`[Logger] Global log level set to: ${level}`);
  },
  
  setGlobalEnabled(enabled) {
    // console.log(`[Logger] Global logging ${enabled ? 'enabled' : 'disabled'}`);
  }
};

// Make logger utilities globally available for Firefox compatibility
window.Logger = Logger;
window.createLogger = createLogger;
window.LoggerConfig = LoggerConfig;