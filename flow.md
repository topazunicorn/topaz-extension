# Topaz Extension Architecture Reference

## Overview

Topaz is a content blocking browser extension with a sophisticated architecture featuring profile-based filtering, dual UI modes, and real-time content analysis. The extension uses a background script for core logic and state management, with a popup interface for user interaction.

## Architecture Components

### Background Script (`background/`)

#### Core Components

1. **BackgroundController** - Main orchestrator
2. **StateManager** - Centralized state and storage management  
3. **TabManager** - Tab lifecycle and communication
4. **MessageRouter** - Inter-component messaging
5. **HeartbeatManager** - Popup lifecycle detection
6. **EventBus** - Internal event system
7. **API** - External service communication

#### Data Storage Structure

```javascript
// Chrome Storage Schema
{
  extensionEnabled: boolean,
  profiles: Profile[],
  userSettings: {
    isPowerUserMode: boolean,
    customizationToggle: boolean, 
    showBlockCounter: boolean
  }
}

// Profile Schema
{
  profileName: string,
  isEnabled: boolean,
  isDefault: boolean,
  whitelistTags: string[],      // Default tags
  blacklistTags: string[],      // Default tags  
  customWhitelist: string[],    // User custom tags
  customBlacklist: string[],    // User custom tags
  allowedWebsites: string[],    // Site restrictions
  colour: string
}
```

### Popup Interface (`popup/`)

#### Simple Architecture

1. **state.js** - Global state management
2. **ui.js** - UI rendering functions
3. **background-api.js** - Background communication
4. **popup.js** - Main controller and event handling

## State Management Flow

### Background State Flow

```
StateManager.initialize()
├── Load from Chrome storage
├── Validate/migrate data
├── Create default profiles if missing
└── Save validated state

State Updates:
User Action → StateManager.method() → Chrome Storage → EventBus.emit() → UI Update
```

### Popup State Flow

```
popup.js initialization:
├── Load settings from background
├── Auto-enable profile for current site (non-power mode)
├── Update local state (window.appState)
└── Render UI (window.ui.renderCurrentView())

State Updates:
UI Interaction → appState.updateState() → backgroundAPI.saveProfiles() → UI Re-render
```

## Operating Modes

### Power User Mode
- **Profile Management**: Create/edit/delete custom profiles
- **Advanced Tagging**: Full control over whitelist/blacklist tags
- **Multi-Profile**: Multiple profiles can be enabled simultaneously
- **Default Profile Consolidation**: Single "Default" button represents all default profiles

### Simple Mode  
- **Single Profile**: Auto-selects appropriate default profile for current site
- **Customization Toggle**: Enable/disable custom tag editing
- **Site-Aware**: Only shows customization on allowed websites
- **Streamlined UI**: Whitelist/blacklist tabs with add/remove functionality

## Communication Patterns

### Popup ↔ Background

```javascript
// Popup to Background
backgroundAPI.saveUserSettings(settings) → MESSAGE_TYPES.UPDATE_USER_SETTINGS
backgroundAPI.saveProfiles(profiles) → MESSAGE_TYPES.ACCUMULATE_PROFILE_DATA
backgroundAPI.toggleExtension(enabled) → MESSAGE_TYPES.EXTENSION_TOGGLED

// Background to Popup (via content script)
MESSAGE_TYPES.HEARTBEAT_PING ← HeartbeatManager
MESSAGE_TYPES.ENABLE/DISABLE ← Extension state changes
```

### Background ↔ Content Script

```javascript
// Analysis Flow
Content Script detects grids → ANALYZE_GRID_STRUCTURE → Background
Background calls API → Returns filtering instructions → Content Script applies filters

// State Sync
Extension toggle → ENABLE/DISABLE → All matching tabs
Profile changes → Refresh tabs for hostname → Re-enable extension
```

## Content Filtering Workflow

### 1. Grid Detection (Content Script)
```
Page Load → Detect grid structures → Send to background for analysis
```

### 2. Background Processing
```
Receive grid data → Get enabled profiles → Extract relevant tags → Call external API
```

### 3. Tag Resolution Logic
```javascript
// Power User Mode
allWhitelistTags = enabledProfiles.flatMap(p => p.whitelistTags)
allBlacklistTags = enabledProfiles.flatMap(p => p.blacklistTags)

// Simple Mode
if (customizationEnabled) {
  tags = defaultProfile.whitelistTags + defaultProfile.customWhitelist
} else {
  tags = defaultProfile.whitelistTags only
}
```

### 4. Content Application
```
API response → Grid hiding instructions → Content script applies → UI updates
```

## Heartbeat System

### Purpose
Detect when popup closes to trigger tab refresh with new profile settings.

### Flow
```
Popup opens → Start heartbeat monitoring → Popup sends pings every 100ms
Popup closes → Missed heartbeats detected → Trigger tab refresh → Apply new settings
```

### Performance Optimization
```javascript
// Only refresh if relevant changes detected
hasRelevantChanges = compareSnapshots(beforeState, afterState)
if (hasRelevantChanges) {
  refreshTabsForHostname(hostname)
}
```

## Profile Auto-Selection Logic

### Simple Mode Site Matching
```javascript
// Get current tab hostname
hostname = new URL(tab.url).hostname.replace(/^www\./, '')

// Find matching default profile
matchingProfile = profiles.find(p => 
  p.isDefault && 
  p.allowedWebsites.some(site => 
    hostname === site || hostname.endsWith('.' + site)
  )
)

// Auto-enable matching profile, disable others
```

## Error Handling & Resilience

### Storage Failures
- Graceful fallback to defaults
- State validation on load
- Atomic save operations

### Communication Failures  
- Retry logic with exponential backoff
- Timeout handling
- Error propagation to UI

### Content Script Resilience
- Tab refresh on communication failure
- Graceful degradation when API unavailable
- State sync verification

## Key Design Patterns

### Event-Driven Architecture
- EventBus for internal coordination
- State changes trigger cascading updates
- Loose coupling between components

### Snapshot-Based Change Detection
- Profile snapshots for efficient diffing
- Only refresh tabs when necessary
- Minimize performance impact

### Dual-Mode UI Strategy
- Same data model, different presentations
- Mode-specific business logic
- Seamless transitions between modes

This architecture provides a robust, scalable foundation for content filtering with sophisticated state management and efficient communication patterns.