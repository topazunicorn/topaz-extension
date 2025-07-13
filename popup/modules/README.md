# Popup Modules Documentation

This directory contains the modular components of the Topaz extension popup. The original monolithic `popup.js` file has been refactored into focused, maintainable modules.

## Architecture Overview

```
popup/
├── popup.js (main controller)
├── popup.html
├── popup.css
└── modules/
    ├── PopupState.js (state management)
    ├── managers/
    │   ├── UIManager.js (UI rendering)
    │   ├── EventHandler.js (event handling)
    │   ├── StorageManager.js (storage operations)
    │   ├── StatsManager.js (stats tracking)
    │   ├── ListManager.js (list management)
    │   └── MessageManager.js (background communication)
    └── utils/
        ├── constants.js (shared constants)
        ├── DOMUtils.js (DOM utilities)
        └── NumberUtils.js (number utilities)
```

## Module Responsibilities

### Core Modules

#### `PopupState.js`
- **Purpose**: Centralized state management
- **Responsibilities**:
  - Manages extension state (enabled/disabled)
  - Handles whitelist/blacklist data
  - Tracks chip states (original/new/deleted)
  - Provides state getters/setters
  - State validation and comparison

#### `UIManager.js`
- **Purpose**: UI rendering and updates
- **Responsibilities**:
  - DOM element initialization
  - UI state updates (toggle, stats, tabs, chips)
  - Confirmation dialog management
  - Number animation
  - Event listener setup for UI elements

#### `EventHandler.js`
- **Purpose**: Event handling coordination
- **Responsibilities**:
  - Initialize all event listeners
  - Handle user interactions (clicks, key presses)
  - Route background messages to appropriate handlers
  - Coordinate between different managers

#### `StorageManager.js`
- **Purpose**: Storage operations
- **Responsibilities**:
  - Load/save extension state
  - Load/save whitelist/blacklist data
  - Manage site statistics
  - Handle storage timeouts and errors
  - Communicate with background script for data

#### `StatsManager.js`
- **Purpose**: Statistics tracking and display
- **Responsibilities**:
  - Load initial statistics
  - Update stats from background messages
  - Refresh stats periodically
  - Coordinate with UI for stats display

#### `ListManager.js`
- **Purpose**: Whitelist/blacklist management
- **Responsibilities**:
  - Add/remove items from lists
  - Handle chip state transitions
  - Reset lists to defaults
  - Clear current list
  - Tab switching logic

#### `MessageManager.js`
- **Purpose**: Background script communication
- **Responsibilities**:
  - Send messages to background script
  - Handle responses and errors
  - Load blocked items from content script
  - Extension toggle functionality

### Utility Modules

#### `utils/constants.js`
- Shared constants (message types, timeouts, etc.)
- Configuration values
- Enum-like objects for states and types

#### `utils/DOMUtils.js`
- HTML escaping utilities
- Confirmation dialog creation
- Overlay management helpers

#### `utils/NumberUtils.js`
- Number formatting (K, M suffixes)
- Number animation utilities
- Element text parsing

## Data Flow

1. **Initialization**: `PopupController` creates all modules and wires them together
2. **UI Setup**: `UIManager` initializes DOM elements and basic UI state
3. **Event Setup**: `EventHandler` sets up all event listeners
4. **State Loading**: `StorageManager` loads extension state and lists
5. **Stats Loading**: `StatsManager` loads and displays statistics
6. **User Interaction**: Events are handled by `EventHandler` and routed to appropriate managers
7. **State Updates**: Changes flow through the state and update the UI
8. **Persistence**: `StorageManager` saves changes when the popup closes

## Benefits of Modular Architecture

1. **Separation of Concerns**: Each module has a single, well-defined responsibility
2. **Testability**: Individual modules can be unit tested in isolation
3. **Maintainability**: Changes to one feature don't affect others
4. **Reusability**: Modules can be reused in other parts of the extension
5. **Readability**: Smaller, focused files are easier to understand
6. **Debugging**: Issues can be isolated to specific modules

## Usage

The main entry point is `popup.js`, which creates a `PopupController` that orchestrates all modules:

```javascript
const popupController = new PopupController();
document.addEventListener("DOMContentLoaded", () => {
  popupController.initialize();
});
```

## Migration from Original Code

The original 1,318-line `popup.js` file has been split into:
- 7 focused modules (156-280 lines each)
- 3 utility modules (31-63 lines each)
- 1 main controller (102 lines)

This reduces complexity while maintaining all original functionality. 