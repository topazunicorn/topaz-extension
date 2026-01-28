# Topaz Extension Architecture

## Overview

Topaz is a Chrome extension that uses AI to filter distracting content from social media platforms. The extension follows a three-tier architecture pattern with clear separation of concerns.

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                        User Interface                        │
│                         (Popup UI)                           │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ├──── Chrome Extension Messages ────┐
                       │                                    │
┌──────────────────────▼────────────────┐   ┌──────────────▼─────────────┐
│       Background Script                │   │    Content Scripts         │
│    (Service Worker)                    │   │   (Injected into pages)    │
│                                        │   │                            │
│  ┌──────────────────────────────┐     │   │  ┌──────────────────────┐  │
│  │  BackgroundController         │     │   │  │ ExtensionController  │  │
│  │  - Manages global state       │     │   │  │ - Orchestrates       │  │
│  │  - Handles API requests       │     │   │  │   page analysis      │  │
│  │  - Routes messages            │     │   │  └──────────┬───────────┘  │
│  └───────┬──────────────────────┘     │   │             │              │
│          │                             │   │  ┌──────────▼───────────┐  │
│  ┌───────▼──────────────────────┐     │   │  │ GridManager          │  │
│  │  StateManager                 │     │   │  │ - Detects grids      │  │
│  │  - Persists extension state   │     │   │  │ - Manages children   │  │
│  └──────────────────────────────┘     │   │  └──────────────────────┘  │
│                                        │   │                            │
│  ┌──────────────────────────────┐     │   │  ┌──────────────────────┐  │
│  │  API                          │     │   │  │ FingerprintManager   │  │
│  │  - Analyzes grid structures   │     │   │  │ - Deduplicates       │  │
│  │  - Communicates with backend  │     │   │  │   content            │  │
│  └──────────────────────────────┘     │   │  └──────────────────────┘  │
│                                        │   │                            │
│  ┌──────────────────────────────┐     │   │  ┌──────────────────────┐  │
│  │  MessageRouter                │     │   │  │ HidingStrategy       │  │
│  │  - Routes incoming messages   │     │   │  │ - Hides elements     │  │
│  └──────────────────────────────┘     │   │  │ - Updates UI         │  │
│                                        │   │  └──────────────────────┘  │
└────────────────────────────────────────┘   └────────────────────────────┘
```

## Core Components

### Background Script

The background script runs as a persistent service worker that manages global state and coordinates between tabs.

#### BackgroundController
- **Responsibility**: Main orchestrator for background operations
- **Key Features**:
  - Manages extension enable/disable state
  - Coordinates message routing
  - Handles tab lifecycle events

#### StateManager
- **Responsibility**: Persists extension state to Chrome storage
- **Key Features**:
  - Saves/loads user settings
  - Tracks block statistics
  - Manages profile data

#### API
- **Responsibility**: Communicates with the Topaz backend
- **Key Features**:
  - Sends grid structures for AI analysis
  - Generates secure visitor IDs
  - Handles API retries

### Content Scripts

Content scripts are injected into web pages to analyze and modify DOM content.

#### ExtensionController
- **Responsibility**: Orchestrates all content script operations
- **Key Features**:
  - Manages component lifecycle
  - Coordinates between managers
  - Handles message events

#### GridManager
- **Responsibility**: Detects and manages grid layouts
- **Key Features**:
  - Finds grid containers (CSS Grid, Flexbox)
  - Extracts grid children
  - Tracks grid state changes

#### GridDetector
- **Responsibility**: Identifies grid patterns in DOM
- **Algorithm**:
  1. Find potential grid containers
  2. Analyze layout properties
  3. Validate minimum children count
  4. Check for repetitive patterns

#### FingerprintManager
- **Responsibility**: Content deduplication using SimHash
- **Key Features**:
  - Generates content fingerprints
  - Detects duplicate/similar content
  - Memory-bounded storage (max 10K fingerprints)

#### HidingStrategy
- **Responsibility**: Manages element hiding logic
- **Key Features**:
  - Multiple hiding methods (display, visibility, opacity)
  - Batch hiding operations
  - Notification coordination

#### AnalysisCoordinator
- **Responsibility**: Coordinates AI analysis requests
- **Key Features**:
  - Checks if analysis is required
  - Manages analysis timeouts
  - Prevents redundant requests

### Observers

#### DOMObserver
- **Responsibility**: Watches for DOM mutations
- **Key Features**:
  - Debounced mutation handling (500ms)
  - Efficient subtree monitoring
  - Graceful cleanup

### UI Components

#### ElementEffects
- **Responsibility**: Visual effects and DOM manipulation
- **Key Features**:
  - Blur effects
  - Hiding animations
  - Element state tracking

#### NotificationManager
- **Responsibility**: User notifications
- **Key Features**:
  - Toast notifications
  - Block counters
  - Error displays

## Data Flow

### Initial Page Load

```
1. Page loads → ExtensionController.enable()
2. ConfigManager loads site config
3. GridManager finds all grids
4. ElementEffects blurs elements
5. AnalysisCoordinator checks if analysis needed
6. Grid structure sent to background
7. Background forwards to API
8. API analyzes and returns hiding instructions
9. HidingStrategy processes instructions
10. Elements hidden, notification shown
```

### DOM Mutation

```
1. DOM mutates → DOMObserver emits event
2. ExtensionController.handleDOMMutation()
3. GridManager finds new/changed grids
4. FingerprintManager checks for duplicates
5. New elements sent for analysis
6. Hiding instructions received
7. Elements hidden
```

## Design Patterns

### 1. Event-Driven Architecture
- **EventBus**: Decouples components through publish-subscribe pattern
- **Benefits**: Loose coupling, easy testing, flexible event handling

### 2. Facade Pattern
- **FingerprintManager**: Simplifies ContentFingerprint API
- **Benefits**: Cleaner interface, easier to use

### 3. Strategy Pattern
- **HidingStrategy**: Encapsulates hiding algorithms
- **Benefits**: Multiple hiding methods, easy to extend

### 4. Observer Pattern
- **DOMObserver**: Watches for DOM changes
- **Benefits**: Reactive to page updates

### 5. Coordinator Pattern
- **AnalysisCoordinator**: Coordinates complex analysis workflow
- **Benefits**: Centralized coordination logic

## Security Considerations

### 1. Secure ID Generation
- Uses `crypto.getRandomValues()` instead of `Math.random()`
- Prevents predictable IDs

### 2. Content Script Isolation
- Content scripts run in isolated world
- No direct access to page JavaScript

### 3. Message Validation
- All messages validated before processing
- Type checking on message payloads

### 4. Memory Limits
- Bounded data structures prevent memory exhaustion
- FIFO eviction for fingerprints and grids

## Performance Optimizations

### 1. Debouncing
- DOM mutations debounced to 500ms
- Prevents excessive processing

### 2. Incremental Analysis
- Only new/changed grids are analyzed
- Reduces API calls

### 3. Fingerprint Caching
- Content fingerprints cached for deduplication
- Prevents re-analyzing same content

### 4. Lazy Loading
- Components initialized on demand
- Reduces initial load time

### 5. Efficient Selectors
- Uses specific CSS selectors
- Minimizes DOM queries

## Error Handling

### Error Hierarchy
```
TopazError (base)
├── AnalysisError
├── GridExtractionError
├── HidingError
├── ConfigError
├── ChromeAPIError
└── FingerprintError
```

### Error Recovery
- Fallback values for failed operations
- Retry logic for network requests
- Graceful degradation on errors

## Testing Strategy

### Unit Tests
- Individual component testing
- Mocked dependencies
- 60%+ code coverage target

### Integration Tests
- Component interaction testing
- Chrome API mocking

### Manual Testing
- Cross-browser testing
- Platform-specific testing (YouTube, Twitter, etc.)

## Future Improvements

1. **Full TypeScript Migration**: Convert .js to .ts
2. **E2E Testing**: Playwright for browser automation
3. **WebAssembly**: Port fingerprinting to WASM
4. **Advanced Caching**: Smart caching strategies
5. **Internationalization**: Multi-language support
