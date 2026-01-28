/**
 * Jest setup file
 * Configures test environment and mocks Chrome APIs
 */

require('@testing-library/jest-dom');

// Mock Chrome APIs
global.chrome = {
  storage: {
    local: {
      get: jest.fn((keys) => Promise.resolve({})),
      set: jest.fn((items) => Promise.resolve()),
      remove: jest.fn((keys) => Promise.resolve()),
      clear: jest.fn(() => Promise.resolve()),
    },
    sync: {
      get: jest.fn((keys) => Promise.resolve({})),
      set: jest.fn((items) => Promise.resolve()),
      remove: jest.fn((keys) => Promise.resolve()),
      clear: jest.fn(() => Promise.resolve()),
    },
  },
  runtime: {
    sendMessage: jest.fn((message) => Promise.resolve({})),
    onMessage: {
      addListener: jest.fn(),
      removeListener: jest.fn(),
    },
    getURL: jest.fn((path) => `chrome-extension://fake-extension-id/${path}`),
    id: 'fake-extension-id',
  },
  tabs: {
    query: jest.fn((queryInfo) => Promise.resolve([])),
    sendMessage: jest.fn((tabId, message) => Promise.resolve({})),
    get: jest.fn((tabId) => Promise.resolve({})),
    update: jest.fn((tabId, updateProperties) => Promise.resolve({})),
  },
};

// Mock crypto.getRandomValues for secure ID generation
if (!global.crypto) {
  global.crypto = {};
}
if (!global.crypto.getRandomValues) {
  global.crypto.getRandomValues = jest.fn((array) => {
    for (let i = 0; i < array.length; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
    return array;
  });
}

// Add custom matchers if needed
expect.extend({
  toBeValidHexString(received) {
    const pass = /^[0-9a-f]+$/.test(received);
    if (pass) {
      return {
        message: () => `expected ${received} not to be a valid hex string`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be a valid hex string`,
        pass: false,
      };
    }
  },
});

// Suppress console warnings in tests (optional)
// global.console = {
//   ...console,
//   warn: jest.fn(),
//   error: jest.fn(),
// };
