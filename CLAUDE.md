# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is the **topaz-extension** directory of the Topaz project - a Chrome extension that provides AI-powered content filtering for social media platforms. The extension integrates with a FastAPI backend to analyze and filter distracting content on YouTube, Twitter/X, LinkedIn, and Reddit.

## Build and Development Commands

### TypeScript Compilation
```bash
# Compile TypeScript to JavaScript
npx tsc

# Watch mode for development
npx tsc --watch
```

### Chrome Extension Development
```bash
# Load extension in Chrome for testing
# 1. Go to chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select the topaz-extension directory

# After making changes, reload the extension:
# Go to chrome://extensions/ and click the reload button for Topaz extension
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

This Chrome extension uses **Manifest V3** with a modular architecture spanning three main contexts:

#### **Context Structure**
- **Background Script** (`src/background/`): Service worker handling core extension logic, API communication, and cross-context messaging
- **Content Scripts** (`src/content/`): Injected into web pages to detect content grids, apply filtering, and manipulate DOM elements
- **Popup Interface** (`src/popup/`): User interface for managing profiles, settings, and extension controls

#### **Core Systems**

**Event-Driven Architecture**
- **EventBus** (`src/background/core/EventBus.js`, `src/content/core/EventBus.js`): Decoupled communication within each context
- **MessageRouter** (`src/background/managers/MessageRouter.js`): Cross-context message routing with registered handlers
- **MessageHandler** (`src/content/messaging/MessageHandler.js`): Content script message handling

**State Management**
- **StateManager** (`src/background/managers/StateManager.js`): Centralized state with Chrome storage persistence
- **AppState** (popup): Local state management for UI interactions
- **Chrome Storage**: Extension state, user profiles, and settings persistence

**Content Analysis Pipeline**
1. **GridDetector** (`src/content/grid/GridDetector.js`): Identifies content containers on social media pages
2. **GridManager** (`src/content/grid/GridManager.js`): Manages detected grids and their children
3. **ContentFingerprint** (`src/content/grid/ContentFingerprint.js`): Tracks analyzed content to prevent re-analysis
4. **Background Analysis**: Grid structures sent to backend for AI-powered filtering decisions
5. **ElementEffects** (`src/content/ui/ElementEffects.js`): Applies hiding/blurring effects based on analysis results

#### **Supported Platforms**

The extension targets specific social media platforms with site-specific configurations:

- **YouTube** (`youtube.com`, `m.youtube.com`): Video recommendations, search results, homepage content
- **Twitter/X** (`twitter.com`, `x.com`): Timeline posts, explore content
- **LinkedIn** (`linkedin.com`): Feed posts and professional content
- **Reddit** (`reddit.com`): Homepage posts, subreddit content, search results

Site-specific behavior is controlled through **ConfigManager** (`src/content/core/ConfigManager.js`) using configuration files.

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

**Message Types** (defined in `src/shared/constants.js`):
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
- `background.js`: Entry point and service worker initialization
- `core/BackgroundController.js`: Main controller orchestrating all background functionality
- `managers/StateManager.js`: Extension state and Chrome storage management
- `managers/TabManager.js`: Chrome tabs API interactions and tab state tracking
- `managers/MessageRouter.js`: Message routing between contexts with handler registration
- `managers/HeartbeatManager.js`: Popup connection monitoring and change detection
- `api.js`: HTTP client for backend API communication

#### **Content Scripts** (`src/content/`)
- `index.js`: Content script entry point and initialization
- `core/ExtensionController.js`: Main content script controller
- `grid/GridDetector.js`: Social media content grid detection algorithms
- `grid/GridManager.js`: Grid state management and element tracking
- `grid/ContentFingerprint.js`: Content deduplication and re-analysis prevention
- `ui/ElementEffects.js`: DOM manipulation for hiding/showing content
- `ui/NotificationManager.js`: Toast notifications for user feedback
- `observers/DOMObserver.js`: Mutation observer for dynamic content detection
- `config.json`: Site-specific configuration for different platforms

#### **Popup Interface** (`src/popup/`)
- `popup.html`: Extension popup HTML structure
- `popup.js`: Main popup initialization and event handling
- `ui.js`: UI rendering and component management
- `state.js`: Local popup state management
- `background-api.js`: Background script communication wrapper

#### **Shared Code** (`src/shared/`)
- `constants.js`: Message types, events, configuration constants, and default profiles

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
- **Output Directory**: `dist/` (though this appears to be development-only)
- **Root Directory**: `src/`
- **Library**: DOM types for browser APIs
- **Strict Mode**: Enabled for type safety

## Development Workflow

### Extension Development Cycle
1. Make changes to TypeScript files in `src/`
2. Compile with `npx tsc` (or use watch mode)
3. Go to `chrome://extensions/` and reload the Topaz extension
4. Test on supported websites (YouTube, Twitter/X, LinkedIn, Reddit)
5. Use browser DevTools to debug:
   - **Background**: Inspect service worker
   - **Content**: F12 on target website
   - **Popup**: Right-click extension icon → Inspect

### Key Development Patterns

**Event-Driven Communication**: All major functionality uses EventBus for loose coupling
**State Persistence**: Chrome storage for settings, profiles, and extension state
**Defensive Programming**: Extensive error handling and graceful degradation
**Site-Specific Logic**: Configuration-driven behavior for different platforms
**Performance Optimization**: Content fingerprinting to avoid re-analysis of unchanged content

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