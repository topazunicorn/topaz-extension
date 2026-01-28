# Contributing to Topaz Extension

Thank you for your interest in contributing to Topaz! This document provides guidelines and instructions for contributing.

## Table of Contents

- [Development Setup](#development-setup)
- [Code Style](#code-style)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)
- [Testing](#testing)
- [Architecture](#architecture)

## Development Setup

### Prerequisites

- Node.js 18.x or higher
- npm 9.x or higher
- Chrome browser (latest version)

### Installation

1. Clone the repository
```bash
git clone https://github.com/yourusername/topaz-extension.git
cd topaz-extension
```

2. Install dependencies
```bash
npm install
```

3. Set up Git hooks
```bash
npm run prepare
```

4. Load the extension in Chrome
   - Open Chrome and navigate to `chrome://extensions`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `topaz-extension` directory

## Code Style

### JavaScript/ESM Modules

- Use ES6 modules (`import/export`)
- Use `const` and `let`, never `var`
- Prefer arrow functions for callbacks
- Use template literals for string interpolation
- Maximum line length: 100 characters

### Naming Conventions

- **Classes**: PascalCase (`GridManager`, `EventBus`)
- **Functions/Methods**: camelCase (`checkAnalysisRequired`, `hideElements`)
- **Constants**: UPPER_SNAKE_CASE (`MESSAGE_TYPES`, `GRID_VALIDATION`)
- **Private methods**: Prefix with underscore (`_formatMessage`)

### JSDoc Comments

All public APIs must have JSDoc comments:

```javascript
/**
 * Generate a cryptographically secure random ID
 * @param {number} [length=16] - Length in bytes
 * @returns {string} Secure hexadecimal ID
 * @example
 * const id = generateSecureId(); // Returns a 32-character hex string
 */
export function generateSecureId(length = 16) {
  // implementation
}
```

### Linting and Formatting

Before committing, run:

```bash
npm run lint        # Check for linting errors
npm run lint:fix    # Auto-fix linting errors
npm run format      # Format code with Prettier
npm run typecheck   # Type check with TypeScript
```

Git hooks will automatically run linting and formatting on staged files.

## Commit Messages

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

### Format
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `perf`: Performance improvements
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

### Examples

```
feat(grid): add support for CSS Grid detection

- Implement grid detection algorithm
- Add unit tests for grid detection
- Update documentation

Closes #123
```

```
fix(hiding): resolve element hiding race condition

The hiding strategy was not properly waiting for fingerprint
checks to complete, causing some elements to be hidden prematurely.

Fixes #456
```

### Commit Co-authorship

When working with Claude Code, include:
```
Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>
```

## Pull Request Process

### 1. Create a Branch

Create a feature branch from `develop`:

```bash
git checkout develop
git pull origin develop
git checkout -b feature/your-feature-name
```

### 2. Make Changes

- Write clean, tested code
- Follow the code style guidelines
- Add tests for new functionality
- Update documentation as needed

### 3. Commit Changes

```bash
git add .
git commit -m "feat(scope): description"
```

### 4. Push to Remote

```bash
git push origin feature/your-feature-name
```

### 5. Create Pull Request

- Go to GitHub and create a Pull Request
- Target the `develop` branch
- Fill out the PR template
- Link related issues

### 6. Code Review

- Address reviewer feedback
- Make requested changes
- Push updates to the same branch

### 7. Merge

Once approved, a maintainer will merge your PR.

## Testing

### Running Tests

```bash
npm test                 # Run all tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Run tests with coverage
```

### Writing Tests

- Place tests in the `tests/` directory
- Match the source file structure
- Name test files with `.test.js` suffix
- Aim for 60%+ code coverage

Example test:

```javascript
import { myFunction } from '../../path/to/module.js';

describe('myFunction', () => {
  test('should return expected value', () => {
    const result = myFunction('input');
    expect(result).toBe('expected');
  });

  test('should handle edge case', () => {
    expect(() => myFunction(null)).toThrow();
  });
});
```

See [TESTING.md](docs/TESTING.md) for detailed testing guide.

## Architecture

### Directory Structure

```
topaz-extension/
├── background/          # Background script (service worker)
│   ├── core/           # Core background components
│   ├── managers/       # State and resource managers
│   └── api.js          # API client
├── content/            # Content scripts
│   ├── core/           # Core content components
│   ├── grid/           # Grid detection and management
│   ├── ui/             # UI components
│   ├── observers/      # DOM observers
│   └── messaging/      # Message handling
├── popup/              # Extension popup UI
├── shared/             # Shared utilities
│   ├── constants.js    # Constants
│   ├── utils.js        # Utility functions
│   ├── logger.js       # Logging
│   ├── errors.js       # Error classes
│   └── performance.js  # Performance monitoring
├── tests/              # Test files
└── docs/               # Documentation
```

### Key Components

See [ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed architecture documentation.

## Code Review Guidelines

### For Reviewers

- Be respectful and constructive
- Focus on code quality and correctness
- Check for:
  - Test coverage
  - Documentation
  - Performance implications
  - Security concerns
  - Code style compliance

### For Contributors

- Respond promptly to feedback
- Ask questions if feedback is unclear
- Make requested changes in new commits
- Keep PRs focused and reasonably sized

## Security

### Reporting Security Issues

Please report security vulnerabilities to [security@example.com] instead of creating public issues.

### Security Best Practices

- Never use `Math.random()` for IDs (use `crypto.getRandomValues()`)
- Validate all inputs
- Sanitize user-generated content
- Use parameterized queries
- Keep dependencies updated

## Performance

### Guidelines

- Avoid synchronous operations in content scripts
- Debounce frequent events (e.g., DOM mutations)
- Use efficient selectors
- Implement lazy loading where appropriate
- Monitor memory usage

### Profiling

```javascript
import { performanceMonitor } from './shared/performance.js';

performanceMonitor.start('operation');
// ... operation code
const duration = performanceMonitor.end('operation');
```

## Documentation

### What to Document

- All public APIs (JSDoc)
- Architecture decisions
- Complex algorithms
- Configuration options
- Breaking changes

### Where to Document

- Code: JSDoc comments
- Architecture: `docs/ARCHITECTURE.md`
- Testing: `docs/TESTING.md`
- Changes: `CHANGELOG.md`

## Getting Help

- Read the documentation in `docs/`
- Check existing issues on GitHub
- Ask questions in pull request comments
- Join our community discussions

## License

By contributing to Topaz, you agree that your contributions will be licensed under the same license as the project.

## Thank You!

Your contributions make Topaz better for everyone. We appreciate your time and effort!
