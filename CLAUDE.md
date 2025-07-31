# Topaz Extension: Architectural Overview

This document serves as a high-level technical guide to the software architecture of the Topaz browser extension. It is intended for developers and AI assistants to quickly understand the core principles, component responsibilities, state management, and data flows of the system.

## 1. Core Architectural Principles

The extension is built on a set of modern, robust software design principles:

-   **Separation of Concerns:** The system is divided into three distinct, independent components (Background, Content, Popup), each with a clearly defined set of responsibilities.
-   **Single Source of Truth:** All persistent, user-configurable state is owned and managed exclusively by the **Background Script's `StateManager`**. This prevents data conflicts and ensures consistency.
-   **Asynchronous Communication:** Components are isolated and communicate via a well-defined, asynchronous message-passing API (`chrome.runtime.sendMessage`).
-   **Decoupled Internals:** Modules *within* a single component (especially the Background and Content scripts) communicate via an **Internal Event Bus**, preventing tight coupling and making the system more modular and maintainable.
-   **Future-Proof State Model:** The core data is stored in a flexible `Profile` structure, even though the UI currently only exposes a simplified, per-site view. This allows for easy expansion to a full multi-profile system in the future without a painful data migration.

## 2. The Three Pillars: Component Breakdown

### A. The Background Script (`src/background/`)

-   **Role:** The persistent, central "brain" of the extension.
-   **Environment:** A long-running Service Worker that exists as long as the browser is open.
-   **Core Responsibilities:**
    1.  **State Management:** Owns, manages, and persists all user settings (the `profiles` array) via the `StateManager`.
    2.  **API Communication:** Acts as the sole intermediary for all requests to the external AI backend via the `API` class.
    3.  **Orchestration:** Manages all browser tabs, broadcasting global commands (like `ENABLE`/`DISABLE`) via the `TabManager`.
    4.  **Message Routing:** Listens for all incoming messages from the Popup and Content Scripts and routes them to the correct handlers via the `MessageRouter`.

### B. The Content Script (`src/content/`)

-   **Role:** The on-page "hands and eyes" of the extension.
-   **Environment:** Injected directly into the DOM of supported websites (YouTube, Twitter, etc.).
-   **Core Responsibilities:**
    1.  **DOM Observation:** Actively watches for page changes (like infinite scroll) using the `DOMObserver`.
    2.  **Content Detection:** Uses a sophisticated, heuristic-based `GridDetector` to find repeating content items (videos, tweets) on the page.
    3.  **Data Management:** Assigns stable IDs to detected content via the `GridManager`.
    4.  **Performance Optimization:** Uses `ContentFingerprint` to deduplicate content, ensuring only new, unique items are sent for analysis.
    5.  **Action Execution:** Receives commands from the Background Script and uses `ElementEffects` to physically blur, hide, or restore elements on the page.

### C. The Popup Script (`src/popup/`)

-   **Role:** The ephemeral, user-facing "face" of the extension.
-   **Environment:** A standard HTML page that is created and destroyed every time the user clicks the extension icon.
-   **Core Responsibilities:**
    1.  **Displaying State:** Fetches the current extension status and the rules for the active website from the Background Script.
    2.  **Capturing Input:** Allows the user to toggle the extension on/off and add/remove words from their custom whitelist and blacklist.
    3.  **Delegating Actions:** Translates user actions into specific messages (e.g., `UPDATE_CUSTOM_LISTS`) and sends them to the Background Script for processing and persistence. It holds no significant logic itself.

## 3. State Management: A Three-Tier System

State is carefully segregated based on its purpose and required lifecycle.

1.  **Persistent Global State (The "Constitution"):**
    -   **Owner:** Background `StateManager`.
    -   **Data:** The `profiles: Profile[]` array.
    -   **Storage:** `chrome.storage.local`. This is the long-term memory of the extension.

2.  **Ephemeral UI State (The "Whiteboard"):**
    -   **Owner:** Popup `State` class.
    -   **Data:** `hostname`, `siteSettings`, `isLoading`.
    -   **Storage:** In-memory only. Wiped clean every time the popup is closed. Its purpose is solely for rendering the current view.

3.  **Ephemeral Runtime State (The "Field Notes"):**
    -   **Owner:** Content Script `ExtensionController` and its modules.
    -   **Data:** The list of tracked grids, seen content fingerprints, and a map of currently hidden elements.
    -   **Storage:** In-memory only, for the lifetime of a single page. It is destroyed on page navigation.

## 4. End-to-End Data Flow Walkthroughs

### Flow A: The Content Analysis Cycle

*This is the core blocking functionality.*

1.  **Detect (Content Script):** A user scrolls, and the `DOMObserver` detects new DOM nodes. The `GridManager` and `GridDetector` identify these as potential content.
2.  **Filter (Content Script):** The `ExtensionController` uses `ContentFingerprint` to filter this list down to only the items whose content has not been seen before.
3.  **Blur (Content Script):** The controller immediately calls `ElementEffects` to apply a blur effect to these new items, providing instant user feedback.
4.  **Request (Content -> Background):** The filtered list of new content is packaged into a `GridStructure` and sent to the Background Script via an `ANALYZE_GRID_STRUCTURE` message. Each grid includes a `gridTag` property - a semantic CSS selector that uniquely identifies the grid container using accessibility-focused attributes (data-*, aria-*, role, etc.), providing contextual information to the AI backend.
5.  **Analyze (Background -> API):** The `BackgroundController` receives the message, retrieves the appropriate rules from the `StateManager`, and makes a `fetch` request to the external AI API.
6.  **Command (Background -> Content):** The AI API responds with a list of element IDs to hide. The `BackgroundController` sends these IDs back to the original Content Script tab via a `HIDE_GRID_CHILDREN` message.
7.  **Act (Content Script):** The `ExtensionController` receives the command. It tells `ElementEffects` to first *unblur* all analyzed items that were *not* flagged, and then *hide* the items that were flagged.

### Flow B: The User Configuration Cycle

*This shows how settings are saved.*

1.  **Open (User -> Popup):** A user clicks the extension icon.
2.  **Request State (Popup -> Background):** The `PopupController` determines the active tab's hostname and sends a `GET_SITE_SETTINGS` message to the Background.
3.  **Provide State (Background -> Popup):** The `StateManager` finds the default profile for that site, packages its rules into a `SiteSettings` object, and sends it back.
4.  **User Action (User -> Popup):** The user adds a new word to their custom blocklist and clicks "Save."
5.  **Delegate Update (Popup -> Background):** The `PopupController` sends an `UPDATE_CUSTOM_LISTS` message to the Background, containing the hostname and the new, complete custom lists.
6.  **Persist State (Background):** The `StateManager` receives the message, finds the correct `Profile` object in its state, updates its `customBlacklist` array, and saves the entire `profiles` array back to `chrome.storage.local`. The change is now permanent.

This architecture creates a robust, maintainable, and efficient system by clearly separating responsibilities and ensuring a predictable, one-way flow of data for state modifications.