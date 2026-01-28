/**
 * Tests for shared/logger.js
 */

import Logger from '../../shared/logger.js';

describe('Logger', () => {
  let logger;
  let consoleErrorSpy;
  let consoleWarnSpy;
  let consoleInfoSpy;
  let consoleLogSpy;

  beforeEach(() => {
    logger = new Logger('TEST');

    // Spy on console methods
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
    consoleWarnSpy = jest.spyOn(console, 'warn').mockImplementation();
    consoleInfoSpy = jest.spyOn(console, 'info').mockImplementation();
    consoleLogSpy = jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    // Restore console methods
    consoleErrorSpy.mockRestore();
    consoleWarnSpy.mockRestore();
    consoleInfoSpy.mockRestore();
    consoleLogSpy.mockRestore();
  });

  describe('constructor', () => {
    test('should create logger with default namespace', () => {
      const defaultLogger = new Logger();
      expect(defaultLogger.namespace).toBe('TOPAZ');
    });

    test('should create logger with custom namespace', () => {
      const customLogger = new Logger('CUSTOM');
      expect(customLogger.namespace).toBe('CUSTOM');
    });
  });

  describe('error', () => {
    test('should log error messages', () => {
      logger.error('Error message', { data: 'value' });
      expect(consoleErrorSpy).toHaveBeenCalled();
    });

    test('should include namespace and level in message', () => {
      logger.error('Error message');
      const call = consoleErrorSpy.mock.calls[0][0];
      expect(call).toContain('[TEST:ERROR]');
      expect(call).toContain('Error message');
    });

    test('should include timestamp', () => {
      logger.error('Error message');
      const call = consoleErrorSpy.mock.calls[0][0];
      expect(call).toMatch(/\[\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    test('should pass additional arguments', () => {
      logger.error('Error message', { key: 'value' }, 123);
      expect(consoleErrorSpy).toHaveBeenCalledWith(
        expect.stringContaining('Error message'),
        { key: 'value' },
        123
      );
    });
  });

  describe('warn', () => {
    test('should log warning messages', () => {
      logger.warn('Warning message');
      expect(consoleWarnSpy).toHaveBeenCalled();
    });

    test('should include namespace and level in message', () => {
      logger.warn('Warning message');
      const call = consoleWarnSpy.mock.calls[0][0];
      expect(call).toContain('[TEST:WARN]');
      expect(call).toContain('Warning message');
    });
  });

  describe('info', () => {
    test('should log info messages', () => {
      logger.info('Info message');
      expect(consoleInfoSpy).toHaveBeenCalled();
    });

    test('should include namespace and level in message', () => {
      logger.info('Info message');
      const call = consoleInfoSpy.mock.calls[0][0];
      expect(call).toContain('[TEST:INFO]');
      expect(call).toContain('Info message');
    });
  });

  describe('debug', () => {
    test('should log debug messages', () => {
      logger.debug('Debug message');
      expect(consoleLogSpy).toHaveBeenCalled();
    });

    test('should include namespace and level in message', () => {
      logger.debug('Debug message');
      const call = consoleLogSpy.mock.calls[0][0];
      expect(call).toContain('[TEST:DEBUG]');
      expect(call).toContain('Debug message');
    });
  });

  describe('setLevel', () => {
    test('should update log level', () => {
      logger.setLevel('ERROR');

      logger.error('Error');
      logger.warn('Warning');
      logger.info('Info');
      logger.debug('Debug');

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(consoleInfoSpy).not.toHaveBeenCalled();
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    test('should handle invalid log level', () => {
      const consoleWarnOriginal = jest.spyOn(console, 'warn').mockImplementation();
      logger.setLevel('INVALID');
      expect(consoleWarnOriginal).toHaveBeenCalledWith(
        expect.stringContaining('Invalid log level')
      );
      consoleWarnOriginal.mockRestore();
    });

    test('should allow WARN level', () => {
      logger.setLevel('WARN');

      logger.error('Error');
      logger.warn('Warning');
      logger.info('Info');

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalled();
      expect(consoleInfoSpy).not.toHaveBeenCalled();
    });

    test('should allow INFO level', () => {
      logger.setLevel('INFO');

      logger.error('Error');
      logger.warn('Warning');
      logger.info('Info');
      logger.debug('Debug');

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalled();
      expect(consoleInfoSpy).toHaveBeenCalled();
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });

    test('should allow DEBUG level', () => {
      logger.setLevel('DEBUG');

      logger.error('Error');
      logger.warn('Warning');
      logger.info('Info');
      logger.debug('Debug');

      expect(consoleErrorSpy).toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalled();
      expect(consoleInfoSpy).toHaveBeenCalled();
      expect(consoleLogSpy).toHaveBeenCalled();
    });
  });

  describe('createChild', () => {
    test('should create child logger with sub-namespace', () => {
      const childLogger = logger.createChild('CHILD');
      expect(childLogger.namespace).toBe('TEST:CHILD');
    });

    test('should create child logger that logs with parent namespace', () => {
      const childLogger = logger.createChild('CHILD');
      childLogger.info('Child message');

      const call = consoleInfoSpy.mock.calls[0][0];
      expect(call).toContain('[TEST:CHILD:INFO]');
    });

    test('should create independent logger instances', () => {
      const childLogger = logger.createChild('CHILD');
      childLogger.setLevel('ERROR');

      // Parent logger should still log at DEBUG level
      logger.debug('Parent debug');
      expect(consoleLogSpy).toHaveBeenCalled();

      // Child logger should not log debug
      consoleLogSpy.mockClear();
      childLogger.debug('Child debug');
      expect(consoleLogSpy).not.toHaveBeenCalled();
    });
  });
});
