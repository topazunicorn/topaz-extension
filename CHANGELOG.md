# Changelog

All notable changes to the Topaz Extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

#### Phase 1: Foundation & Quick Wins
- **ESLint and Prettier** configuration for code quality
- **Git hooks** with Husky and lint-staged for automated linting
- **Secure ID generation** using `crypto.getRandomValues()` instead of `Math.random()`
- **Logging infrastructure** with environment-aware `Logger` class
- npm scripts for linting (`lint`, `lint:fix`), formatting (`format`, `format:check`)

#### Phase 2: Testing Foundation
- **Jest** test framework with jsdom environment
- **Babel** integration for ES6 module support in tests
- **Testing utilities** including Chrome API mocks and custom matchers
- **Test coverage** configuration with 30% threshold
- **46 passing tests** covering:
  - Secure ID generation (100% coverage)
  - Logger functionality (100% coverage)
  - EventBus pattern (comprehensive)

#### Phase 3: Architecture Refactoring
- **AnalysisCoordinator** class for managing analysis requests and timeouts
- **HidingStrategy** class consolidating element hiding logic
- **FingerprintManager** class as facade for ContentFingerprint operations
- **URL Matcher** utility for hostname normalization and pattern matching
- **Memory leak prevention**:
  - Maximum limits for fingerprints (10,000) and grids (1,000)
  - FIFO eviction strategy for bounded data structures
  - `MEMORY_LIMITS` constants in shared/constants.js
- **ExtensionController refactoring**: Reduced from 735 to 600 lines (18% reduction)

#### Phase 4: TypeScript via JSDoc
- **TypeScript** configuration in check-only mode (no compilation)
- **Type definitions** file with comprehensive JSDoc typedefs
- **JSDoc annotations** added to all new classes and critical functions
- `typecheck` npm script for type validation
- Type definitions for:
  - Grid structures
  - Fingerprint operations
  - Message payloads
  - Configuration objects

#### Phase 5: Error Handling
- **Custom error classes**:
  - `TopazError` (base class)
  - `AnalysisError`
  - `GridExtractionError`
  - `HidingError`
  - `ConfigError`
  - `ChromeAPIError`
  - `FingerprintError`
- **ErrorHandler** utility with:
  - Centralized error handling
  - Error wrapping for async/sync functions
  - Fallback support
  - Safe JSON parsing/stringification
- **Retry logic**:
  - `retryWithBackoff` for exponential backoff
  - `retryWithFixedDelay` for fixed delays
  - Network error detection
  - HTTP error retry strategies
- **AbortController management**:
  - `AbortControllerManager` for cancellable operations
  - Prevents duplicate API calls
  - Automatic cleanup

#### Phase 6: Performance Optimization
- **Constants extraction**:
  - `FINGERPRINT_DEFAULTS`
  - `RETRY_CONFIG`
  - `DEBOUNCE_DELAYS`
- **PerformanceMonitor** class for:
  - Operation timing tracking
  - Slow operation detection
  - Statistics gathering
  - Performance marks and measures

#### Phase 7: CI/CD Automation
- **GitHub Actions CI** workflow:
  - Automated linting on push/PR
  - Type checking
  - Test execution with coverage
  - Codecov integration
  - Build artifact generation
- **Release workflow**:
  - Automated releases on version tags
  - Extension packaging
  - GitHub release creation with notes
- **Dependabot** configuration:
  - Weekly npm dependency updates
  - Monthly GitHub Actions updates
  - Automated PR creation

#### Phase 8: Documentation
- **Architecture documentation** (`docs/ARCHITECTURE.md`):
  - Architecture diagrams
  - Component descriptions
  - Data flow documentation
  - Design patterns explanation
  - Security considerations
  - Performance optimizations
- **Testing guide** (`docs/TESTING.md`):
  - Running tests
  - Writing tests
  - Mocking strategies
  - Best practices
  - Debugging tips
- **Contributing guide** (`CONTRIBUTING.md`):
  - Development setup
  - Code style guidelines
  - Commit message conventions
  - Pull request process
  - Testing requirements

### Changed

- **ExtensionController**: Refactored to use new focused classes (AnalysisCoordinator, HidingStrategy, FingerprintManager)
- **Security**: All ID generation now uses cryptographically secure methods
- **Memory management**: Added bounds to prevent unbounded growth in data structures
- **Test environment**: Upgraded from basic Jest to comprehensive testing setup with Babel and jsdom

### Fixed

- **Security vulnerability**: Replaced `Math.random()` with `crypto.getRandomValues()` in:
  - `background/api.js` (visitor ID generation)
  - `content/ui/ElementEffects.js` (element ID generation)

### Performance

- **Memory usage**: Reduced risk of memory leaks with bounded data structures
- **Code organization**: Improved maintainability with smaller, focused classes
- **Type safety**: Enhanced IDE support and caught potential errors with JSDoc type checking

### Documentation

- Added comprehensive architecture documentation
- Created detailed testing guide
- Established contributing guidelines
- Added inline JSDoc comments to all public APIs

## [0.1.1] - Previous Version

### Features
- Grid detection and management
- Content fingerprinting for deduplication
- AI-powered content analysis
- Multiple hiding methods (display, visibility, opacity)
- User notification system
- Profile management
- Block statistics tracking

### Supported Platforms
- YouTube
- Twitter/X
- LinkedIn
- Reddit

---

## How to Update

When making changes:

1. Add entries under the `[Unreleased]` section
2. Follow the format: `### Added/Changed/Deprecated/Removed/Fixed/Security`
3. Provide clear, concise descriptions
4. Include relevant file paths or component names
5. On release, move `[Unreleased]` changes to a new version section

## Version Tags

When creating a new release:

```bash
git tag -a v0.2.0 -m "Release v0.2.0"
git push origin v0.2.0
```

This will trigger the automated release workflow.
