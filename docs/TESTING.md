# Testing Guide

## Overview

This guide covers how to run tests, write new tests, and maintain test coverage for the Topaz extension.

## Running Tests

### Run all tests
```bash
npm test
```

### Run tests in watch mode
```bash
npm run test:watch
```

### Run tests with coverage
```bash
npm run test:coverage
```

### Run specific test file
```bash
npm test -- tests/shared/utils.test.js
```

### Run tests matching pattern
```bash
npm test -- --testNamePattern="generateSecureId"
```

## Test Structure

```
tests/
├── setup.js                    # Global test setup
├── shared/
│   ├── utils.test.js          # Utility function tests
│   └── logger.test.js         # Logger tests
├── content/
│   ├── core/
│   │   └── EventBus.test.js   # EventBus tests
│   └── grid/
│       ├── ContentFingerprint.test.js
│       └── GridManager.test.js
└── background/
    └── managers/
        └── StateManager.test.js
```

## Writing Tests

### Basic Test Structure

```javascript
import { functionToTest } from '../../path/to/module.js';

describe('functionToTest', () => {
  test('should do something', () => {
    const result = functionToTest(input);
    expect(result).toBe(expectedValue);
  });

  test('should handle edge case', () => {
    expect(() => functionToTest(badInput)).toThrow();
  });
});
```

### Testing Async Functions

```javascript
describe('asyncFunction', () => {
  test('should resolve with data', async () => {
    const result = await asyncFunction();
    expect(result).toEqual({ data: 'value' });
  });

  test('should reject with error', async () => {
    await expect(asyncFunction(badInput)).rejects.toThrow('Error message');
  });
});
```

### Mocking Chrome APIs

Chrome APIs are pre-mocked in `tests/setup.js`. You can customize them per test:

```javascript
describe('myFunction', () => {
  beforeEach(() => {
    // Reset mocks before each test
    jest.clearAllMocks();
  });

  test('should use chrome.storage', async () => {
    // Mock implementation
    chrome.storage.local.get.mockResolvedValue({ key: 'value' });

    const result = await myFunction();

    expect(chrome.storage.local.get).toHaveBeenCalledWith(['key']);
    expect(result).toEqual({ key: 'value' });
  });
});
```

### Testing Classes

```javascript
import MyClass from '../../path/to/MyClass.js';

describe('MyClass', () => {
  let instance;

  beforeEach(() => {
    instance = new MyClass();
  });

  afterEach(() => {
    // Cleanup
    instance = null;
  });

  test('should initialize with defaults', () => {
    expect(instance.property).toBe(defaultValue);
  });

  test('should call method correctly', () => {
    const spy = jest.spyOn(instance, 'method');
    instance.method('arg');
    expect(spy).toHaveBeenCalledWith('arg');
  });
});
```

### Testing EventBus

```javascript
class EventBus {
  // ... EventBus implementation
}

describe('EventBus', () => {
  let eventBus;

  beforeEach(() => {
    eventBus = new EventBus();
  });

  test('should emit and receive events', () => {
    const callback = jest.fn();
    eventBus.on('test-event', callback);
    eventBus.emit('test-event', 'data');
    expect(callback).toHaveBeenCalledWith('data');
  });
});
```

### Testing DOM Manipulation

```javascript
describe('DOMFunction', () => {
  beforeEach(() => {
    // Set up DOM
    document.body.innerHTML = `
      <div id="container">
        <span class="item">Item 1</span>
        <span class="item">Item 2</span>
      </div>
    `;
  });

  afterEach(() => {
    // Clean up DOM
    document.body.innerHTML = '';
  });

  test('should find elements', () => {
    const elements = document.querySelectorAll('.item');
    expect(elements.length).toBe(2);
  });
});
```

## Mocking Strategies

### Mocking Modules

```javascript
// Mock entire module
jest.mock('../../path/to/module.js', () => ({
  functionName: jest.fn(() => 'mocked value'),
}));

// Partial mock
jest.mock('../../path/to/module.js', () => ({
  ...jest.requireActual('../../path/to/module.js'),
  specificFunction: jest.fn(),
}));
```

### Mocking Timers

```javascript
describe('timedFunction', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  test('should call callback after delay', () => {
    const callback = jest.fn();
    timedFunction(callback, 1000);

    jest.advanceTimersByTime(1000);
    expect(callback).toHaveBeenCalled();
  });
});
```

### Mocking Fetch

```javascript
describe('fetchData', () => {
  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterEach(() => {
    global.fetch.mockRestore();
  });

  test('should fetch data', async () => {
    fetch.mockResolvedValue({
      ok: true,
      json: async () => ({ data: 'value' }),
    });

    const result = await fetchData();
    expect(result).toEqual({ data: 'value' });
  });
});
```

## Custom Matchers

Custom matchers are defined in `tests/setup.js`:

```javascript
// Example usage
expect('abc123').toBeValidHexString();
```

### Adding Custom Matchers

```javascript
expect.extend({
  toBeWithinRange(received, floor, ceiling) {
    const pass = received >= floor && received <= ceiling;
    if (pass) {
      return {
        message: () => `expected ${received} not to be within range ${floor} - ${ceiling}`,
        pass: true,
      };
    } else {
      return {
        message: () => `expected ${received} to be within range ${floor} - ${ceiling}`,
        pass: false,
      };
    }
  },
});
```

## Coverage Goals

| Metric | Target | Current |
|--------|--------|---------|
| Lines | 60% | TBD |
| Functions | 60% | TBD |
| Branches | 50% | TBD |
| Statements | 60% | TBD |

## Testing Best Practices

### 1. Test One Thing at a Time
```javascript
// Good
test('should add two numbers', () => {
  expect(add(1, 2)).toBe(3);
});

// Bad
test('should do multiple things', () => {
  expect(add(1, 2)).toBe(3);
  expect(subtract(5, 2)).toBe(3);
  expect(multiply(2, 3)).toBe(6);
});
```

### 2. Use Descriptive Test Names
```javascript
// Good
test('should return empty array when no items match filter', () => {});

// Bad
test('filters work', () => {});
```

### 3. Arrange, Act, Assert
```javascript
test('should calculate total price', () => {
  // Arrange
  const items = [{ price: 10 }, { price: 20 }];

  // Act
  const total = calculateTotal(items);

  // Assert
  expect(total).toBe(30);
});
```

### 4. Don't Test Implementation Details
```javascript
// Good - test behavior
test('should hide element', () => {
  hideElement(element);
  expect(element).not.toBeVisible();
});

// Bad - test implementation
test('should set display to none', () => {
  hideElement(element);
  expect(element.style.display).toBe('none');
});
```

### 5. Use beforeEach for Setup
```javascript
describe('MyClass', () => {
  let instance;

  beforeEach(() => {
    instance = new MyClass();
  });

  test('test 1', () => {
    // instance is fresh for each test
  });

  test('test 2', () => {
    // instance is fresh for each test
  });
});
```

## Debugging Tests

### Run specific test in debug mode
```bash
node --inspect-brk node_modules/.bin/jest --runInBand tests/shared/utils.test.js
```

### Use console.log
```javascript
test('debugging test', () => {
  const value = complexFunction();
  console.log('value:', value);
  expect(value).toBe(expected);
});
```

### Use debugger statement
```javascript
test('debugging with debugger', () => {
  debugger; // Execution will pause here
  const value = complexFunction();
  expect(value).toBe(expected);
});
```

## Continuous Integration

Tests run automatically on:
- Every push to `main` or `develop`
- Every pull request
- Before releases

See `.github/workflows/ci.yml` for CI configuration.

## Troubleshooting

### Tests timeout
Increase timeout:
```javascript
test('slow test', async () => {
  // test code
}, 10000); // 10 second timeout
```

### Module not found
Check import paths and ensure module exports are correct.

### Chrome API mocks not working
Verify mocks are set up in `tests/setup.js` and imported correctly.

### Coverage not updating
Delete coverage directory and run tests again:
```bash
rm -rf coverage && npm run test:coverage
```

## Resources

- [Jest Documentation](https://jestjs.io/docs/getting-started)
- [Testing Library Documentation](https://testing-library.com/docs/)
- [Chrome Extensions Testing Guide](https://developer.chrome.com/docs/extensions/mv3/tut_testing/)
