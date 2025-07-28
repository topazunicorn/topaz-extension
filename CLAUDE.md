# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **topaz-extension** directory of the Topaz project - a Chrome extension that provides AI-powered content filtering for social media platforms. The extension integrates with a FastAPI backend to analyze and filter distracting content on YouTube, Twitter/X, LinkedIn, and Reddit.

## Build and Development Commands

### Build System Commands
```bash
# Full build (TypeScript compilation + asset copying)
npm run build

# Development with watch mode
npm run watch

# Copy assets only
npm run copy-assets

# Clean build artifacts
npm run clean

# Development cycle (build once then watch)
npm run dev
```

### Chrome Extension Development
```bash
# Load extension in Chrome for testing
# 1. Go to chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the DIST folder (not src folder)

# After making changes:
# 1. Run npm run build to compile changes
# 2. Go to chrome://extensions/ and click reload button for Topaz extension
```

### Testing and Debugging
```bash
# Background script debugging:
# Go to chrome://extensions/ → Topaz → "Inspect views: service worker"

# Content script debugging:
# Open developer tools (F12) on any supported website

# Popup debugging:
# Right-click the Topaz extension icon → "Inspect popup"
```

## Project Architecture

### Extension Architecture Overview

IMPORTANT INFORMATION: NEVER MODIFY DIST, ONLY EVER MODIFY THE src/ folder

This Chrome extension uses **Manifest V3** with a modular architecture spanning three main contexts:

#### **Context Structure**
- **Background Script** (`src/background/`): Service worker handling core extension logic, API communication, and cross-context messaging
- **Content Scripts** (`src/content/`): Injected into web pages to detect content grids, apply filtering, and manipulate DOM elements
- **Popup Interface** (`src/popup/`): User interface for managing profiles, settings, and extension controls

#### **Core Systems**

**Event-Driven Architecture**
- **EventBus** (`src/background/core/EventBus.ts`, `src/content/core/EventBus.ts`): Decoupled communication within each context
- **MessageRouter** (`src/background/managers/MessageRouter.ts`): Cross-context message routing with registered handlers
- **MessageHandler** (`src/content/messaging/MessageHandler.ts`): Content script message handling

**State Management**
- **Background StateManager** (`src/background/managers/StateManager.ts`): Manages shared states only (extensionEnabled, profiles, showBlockCounter)
- **Popup StateManager** (`src/popup/state.ts`): Combined popup-local state manager handling isPowerUserMode, customizationToggle, globalBlockStats, and all UI states
- **Chrome Storage**: Component-specific storage keys with automatic migration from legacy formats

**Content Analysis Pipeline**
1. **GridDetector** (`src/content/grid/GridDetector.ts`): Identifies content containers on social media pages
2. **GridManager** (`src/content/grid/GridManager.ts`): Manages detected grids and their children
3. **ContentFingerprint** (`src/content/grid/ContentFingerprint.ts`): Tracks analyzed content to prevent re-analysis
4. **Background Analysis**: Grid structures sent to backend for AI-powered filtering decisions
5. **ElementEffects** (`src/content/ui/ElementEffects.ts`): Applies hiding/blurring effects based on analysis results

#### **Supported Platforms**

The extension targets specific social media platforms with site-specific configurations:

- **YouTube** (`youtube.com`, `m.youtube.com`): Video recommendations, search results, homepage content
- **Twitter/X** (`twitter.com`, `x.com`): Timeline posts, explore content
- **LinkedIn** (`linkedin.com`): Feed posts and professional content
- **Reddit** (`reddit.com`): Homepage posts, subreddit content, search results

Site-specific behavior is controlled through **ConfigManager** (`src/content/core/ConfigManager.ts`) using configuration files.

#### **Profile System**

**Profile Structure**: Each profile contains:
- `whitelistTags` / `blacklistTags`: Content categories for filtering decisions
- `allowedWebsites`: Platforms where the profile applies
- `isEnabled`: Profile activation state
- `isDefault`: Built-in profiles vs user-created profiles

**Profile Management**:
- **Default Profiles**: Pre-configured for each supported platform with sensible defaults
- **Custom Profiles**: User-created profiles with custom filtering rules
- **Auto-Enabling**: In simple mode, appropriate default profiles are automatically enabled based on current website

#### **Communication Flow**

**Cross-Context Messaging**:
```
Content Script → Background → API Backend
     ↓              ↓           ↓
Grid Detection → Analysis → Filtering Instructions
     ↓              ↓           ↓
DOM Updates ← Message Router ← Response Processing
```

**Message Types** (defined in `src/shared/constants.ts`):
- `ANALYZE_GRID_STRUCTURE`: Send detected content grids for AI analysis
- `HIDE_GRID_CHILDREN`: Apply filtering results to hide specific content
- `CHECK_ANALYSIS_REQUIRED`: Verify if current site needs content analysis
- `EXTENSION_TOGGLED`: Global enable/disable state changes

#### **API Integration**

**Backend Communication**:
- **Endpoint**: `POST /fetch_distracting_chunks` at `https://my.topazblock.com`
- **Payload**: Grid structure with content text and metadata
- **Response**: Instructions for which content elements to hide
- **Chunking**: Large grid structures are split into chunks for processing
- **Rate Limiting**: IP-based request limiting with hourly reset

### File Organization

#### **Background Context** (`src/background/`)
- `background.ts`: Entry point and service worker initialization
- `core/BackgroundController.ts`: Main controller orchestrating all background functionality
- `managers/StateManager.ts`: Extension state and Chrome storage management
- `managers/TabManager.ts`: Chrome tabs API interactions and tab state tracking
- `managers/MessageRouter.ts`: Message routing between contexts with handler registration
- `managers/HeartbeatManager.ts`: Popup connection monitoring and change detection
- `api.ts`: HTTP client for backend API communication

#### **Content Scripts** (`src/content/`)
- `index.ts`: Content script entry point and initialization
- `core/ExtensionController.ts`: Main content script controller
- `core/ConfigManager.ts`: Site-specific configuration management
- `grid/GridDetector.ts`: Social media content grid detection algorithms
- `grid/GridManager.ts`: Grid state management and element tracking
- `grid/ContentFingerprint.ts`: Content deduplication and re-analysis prevention
- `ui/ElementEffects.ts`: DOM manipulation for hiding/showing content
- `ui/NotificationManager.ts`: Toast notifications for user feedback
- `observers/DOMObserver.ts`: Mutation observer for dynamic content detection
- `messaging/MessageHandler.ts`: Content script message handling
- `config.json`: Site-specific configuration for different platforms

#### **Popup Interface** (`src/popup/`)
- `popup.html`: Extension popup HTML structure
- `popup.ts`: Main popup initialization and event handling
- `ui.ts`: UI rendering and component management
- `state.ts`: Combined popup state manager with Chrome storage persistence (no ES module imports)
- `background-api.ts`: Background script communication wrapper

#### **Shared Code** (`src/shared/`)
- `constants.ts`: Message types, events, configuration constants, and default profiles
- `types/`: Organized TypeScript type definitions by category
  - `index.ts`: Centralized type exports
  - `core.ts`: Profile, ExtensionState, GlobalBlockStats
  - `messaging.ts`: MessageResponse, MessageHandler
  - `content.ts`: GridData, GridStructure, GridChild
  - `events.ts`: EventCallback, UnsubscribeFunction
  - `chrome.ts`: TabInfo, ChromeStorageData
  - `config.ts`: SiteConfig, ConfigData
  - `api.ts`: ApiRequest, ApiResponse
  - `ui.ts`: PopupState
  - `utility.ts`: DeepPartial, RequiredFields

## Configuration Files

### Site-Specific Configuration (`src/content/config.json`)

Each supported platform has specific configuration controlling:
- **URL Pattern**: Regex patterns for matching specific pages
- **Tags to Ignore**: DOM elements to exclude from analysis
- **Tags to Collapse**: Elements to automatically hide
- **Hiding Method**: How to hide elements (`display`, `height`, etc.)
- **Skip Extraction**: Whether to bypass content analysis entirely

Example configuration structure:
```json
{
  "youtube": {
    "urlPattern": "^(https?://)?(www\\.)?youtube\\.com/?$",
    "tagsToIgnore": ["ytd-continuation-item-renderer", "body", "video"],
    "tagsToCollapse": [".ytd-rich-section-renderer"],
    "skipExtraction": false,
    "hidingMethod": "display"
  }
}
```

### TypeScript Configuration (`tsconfig.json`)

The project uses TypeScript with ES2020 target and ESNext modules:
- **Output Directory**: `dist/` (compiled JavaScript for Chrome)
- **Root Directory**: `src/`
- **Library**: DOM types for browser APIs
- **Strict Mode**: Currently relaxed (`false`) for gradual migration
- **Type Organization**: Organized types folder `src/shared/types/` with category-based files
- **Module System**: ES modules with `.js` extensions for imports (required for Chrome)

### Current TypeScript Migration Status

**✅ Completed Conversions:**
- Core infrastructure: EventBus, StateManager, MessageRouter
- Shared types system with organized folder structure
- Background API client and BackgroundController
- Background managers (TabManager, HeartbeatManager)
- Content script core (ExtensionController, ConfigManager)
- Content grid system (GridDetector, GridManager, ContentFingerprint) 
- Content UI components (ElementEffects, NotificationManager)
- Content messaging and observers
- Build system with automated asset copying

**✅ Completed Conversions:**
- All core components are now converted to TypeScript
- Popup state management system with combined state manager for Chrome extension compatibility
- Final content script entry point (index.ts)

### Type System Architecture

**Organized Types Folder** (`src/shared/types/`):
- **`core.ts`**: Profile, ExtensionState, GlobalBlockStats, InternalState
- **`messaging.ts`**: MessageResponse, MessageHandler for cross-context communication
- **`content.ts`**: GridData, GridStructure, GridChild for content analysis
- **`events.ts`**: EventCallback, UnsubscribeFunction for EventBus systems
- **`chrome.ts`**: TabInfo, ChromeStorageData for browser APIs
- **`config.ts`**: SiteConfig, ConfigData for platform settings
- **`api.ts`**: ApiRequest, ApiResponse for backend communication
- **`ui.ts`**: PopupState for interface management
- **`utility.ts`**: DeepPartial, RequiredFields for advanced patterns
- **`index.ts`**: Centralized re-exports from all category files

**Type Import Patterns**:
```typescript
// Import specific types from category files
import type { Profile, ExtensionState } from '../../shared/types/core.js';
import type { MessageResponse } from '../../shared/types/messaging.js';

// Import multiple types from centralized index
import type { Profile, MessageResponse, GridData } from '../../shared/types/index.js';

// Import constants and derived types
import { MESSAGE_TYPES } from '../../shared/constants.js';
import type { MessageType } from '../../shared/constants.js';
```

### TypeScript Development Guidelines

**Adding New Types:**
1. Determine the appropriate category file in `src/shared/types/`
2. Add the type to the relevant category file (e.g., `core.ts`, `messaging.ts`)
3. Export the type from `src/shared/types/index.ts`
4. Update imports in relevant files

**Import Best Practices:**
```typescript
// ✅ Import specific types from category files
import type { Profile } from '../../shared/types/core.js';

// ✅ Import multiple related types from index
import type { GridData, ApiResponse } from '../../shared/types/index.js';

// ❌ Avoid importing from constants.ts for types
// Use this only for backward compatibility
```

**Common TypeScript Patterns:**
- Use `// @ts-ignore` sparingly for complex legacy code during migration
- Prefer explicit typing over `any` when possible
- Use `Promise<void>` for async functions that don't return values
- Import types with `import type` syntax for better build optimization

## Development Workflow

### Extension Development Cycle
1. Make changes to TypeScript files in `src/`
2. Run `npm run build` to compile and copy assets to `dist/`
3. Go to `chrome://extensions/` and reload the Topaz extension
4. Test on supported websites (YouTube, Twitter/X, LinkedIn, Reddit)
5. Use browser DevTools to debug:
   - **Background**: Inspect service worker
   - **Content**: F12 on target website
   - **Popup**: Right-click extension icon → Inspect

**Pro Tip**: Use `npm run watch` during development to automatically recompile on file changes.

### Key Development Patterns

**Event-Driven Communication**: All major functionality uses EventBus for loose coupling
**State Persistence**: Chrome storage for settings, profiles, and extension state
**Type-Safe Development**: Organized TypeScript types with category-based imports
**Site-Specific Logic**: Configuration-driven behavior for different platforms
**Performance Optimization**: Content fingerprinting to avoid re-analysis of unchanged content
**Modular Architecture**: Dependency injection patterns for testable service layers

### Extension Permissions

The extension requires:
- **Storage**: Profile and settings persistence
- **Tabs**: Active tab detection and URL monitoring
- **Host Permissions**: Access to YouTube, Twitter/X, LinkedIn, and Reddit domains

### Content Security and Privacy

- **No Sensitive Data**: Extension does not access or store personal information
- **Content Analysis**: Only sends text content for AI analysis, no personal data
- **Rate Limiting**: API requests are throttled to prevent abuse
- **Visitor ID**: Uses anonymized visitor ID for feedback and analytics

## Testing and Troubleshooting

### Common Development Issues

**Extension Not Loading:**
1. Ensure you're loading the `dist/` folder, not `src/`
2. Run `npm run build` after any changes
3. Check Chrome Developer Tools console for errors
4. Verify manifest.json syntax is valid

**TypeScript Compilation Errors:**
- The project uses relaxed TypeScript settings (`"strict": false`)
- Use `// @ts-ignore` for complex legacy code during migration
- Check import paths use `.js` extensions (required for Chrome ES modules)

**Content Script Not Working:**
1. Check if the website URL matches patterns in `src/content/config.json`
2. Verify host permissions in `manifest.json`
3. Use F12 Developer Tools on the target website to see console errors
4. Check if the extension is enabled for the current tab

**Background Script Issues:**
1. Go to `chrome://extensions/` → Topaz → "Inspect views: service worker"
2. Check for registration errors in the console
3. Verify message handlers are properly registered in BackgroundController

### Architecture Notes for Development

**Message Flow:** Always use the established message routing system rather than direct chrome.runtime calls
**State Changes:** All state modifications should go through StateManager to ensure persistence
**Error Handling:** Use the EventBus error events for consistent error reporting
**Performance:** Content fingerprinting prevents re-analysis - clear fingerprints when needed for testing