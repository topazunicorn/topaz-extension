# Popup Module Architecture

## Overview

The popup uses an **event-driven architecture** built around a central EventBus, providing loose coupling between components and clear communication patterns. **All data comes from the background script** - the popup does not access Chrome storage directly.

## Folder Structure

```
popup/
├── core/                    # Core infrastructure
│   ├── EventBus.js         # Central pub-sub implementation
│   ├── constants.js        # Event names and constants
│   └── PopupController.js  # Central orchestrator
├── states/                  # State management classes
│   ├── PopupState.js       # Main popup state
│   └── ProfileState.js     # Profile state management
├── managers/                # Business logic managers
│   ├── MessageManager.js   # Background communication
│   ├── UIManager.js        # DOM updates and rendering
│   ├── EventHandler.js     # DOM event handling
│   └── HeartbeatResponder.js # Popup lifecycle management
├── utils/                   # Utility functions
│   ├── DOMUtils.js         # DOM manipulation helpers
│   └── NumberUtils.js      # Number formatting utilities
└── popup.js                # Main entry point
```

## Core Components

### EventBus (`core/EventBus.js`)
- Central pub-sub implementation
- Handles all inter-module communication
- Supports one-time events and debug mode
- Error isolation for callbacks

### PopupController (`core/PopupController.js`)
- Central orchestrator for the popup
- Initializes all managers and states with EventBus
- Sets up event listeners for coordination
- Manages popup lifecycle

### Constants (`core/constants.js`)
- Centralized event names and message types
- Follows namespace pattern: `domain:action`
- Shared constants between modules

## State Classes

### PopupState (`states/PopupState.js`)
- Main popup state container
- Manages extension enabled/disabled state
- Handles UI state
- Provides state getters and setters

### ProfileState (`states/ProfileState.js`)
- Manages profile configurations and active states
- Handles profile loading from background
- Manages profile toggle operations
- Emits profile update events

## Manager Classes

### MessageManager (`managers/MessageManager.js`)
- **Purpose**: Bridge between popup and background script
- **Data Sources**: Extension state, profiles (all from background)
- **Emits**: Background communication events, state changes

### UIManager (`managers/UIManager.js`)
- **Purpose**: Updates DOM based on state changes
- **Listens to**: Data events, state changes
- **Emits**: UI lifecycle events

### EventHandler (`managers/EventHandler.js`)
- **Purpose**: Converts DOM events to semantic events
- **Listens to**: DOM events
- **Emits**: User action events

### HeartbeatResponder (`managers/HeartbeatResponder.js`)
- **Purpose**: Maintains popup-background connection
- **Listens to**: Popup lifecycle events
- **Emits**: Heartbeat events

## Event Flow

### Example: Extension Toggle
```
1. User clicks toggle → EventHandler emits USER_EXTENSION_TOGGLED
2. MessageManager listens → sends message to background
3. Background responds → MessageManager emits STATE_EXTENSION_TOGGLED  
4. UIManager listens → updates toggle UI
```

### Example: Profile Toggle
```
1. User clicks profile → EventHandler emits USER_PROFILE_TOGGLED
2. ProfileState listens → updates state and saves to background
3. ProfileState emits DATA_PROFILES_UPDATED
4. UIManager listens → updates profile UI
```

## Event Categories

### UI Events
- `ui:rendered` - DOM ready
- `ui:refreshed` - UI needs update
- `ui:loadingStart/End` - Loading states

### Data Events
- `data:profilesLoaded` - Profile data received from background

### User Events
- `user:extensionToggled` - Extension on/off
- `user:profileToggled` - Profile enabled/disabled
- `user:itemUnhidden` - Item restored

### Background Events
- `background:messageReceived` - Message from background
- `background:messageSent` - Message to background
- `background:messageError` - Communication error

### State Events
- `state:changed` - State updated
- `state:synced` - State saved to background
- `state:error` - State operation failed

## Data Flow Principle

**No Direct Storage Access**: The popup never directly accesses Chrome storage. All data flows through the background script:

1. **Extension State**: `MessageManager` → Background → Response
2. **Profiles**: `ProfileState` → Background → Response

This ensures:
- Consistent data access patterns
- Centralized storage management in background
- Better error handling and retry logic
- Cleaner separation of concerns

## Benefits

1. **Loose Coupling** - Components don't directly depend on each other
2. **Clear Communication** - Event names describe what happened
3. **Easy Testing** - Each component can be tested in isolation 