### **Architectural Analysis of the Topaz Extension**

This document provides a comprehensive overview of the software architecture for the Topaz extension. It details the system's structure, state management principles, communication protocols, and the end-to-end flow of its primary operations.

---

### **1. High-Level Structure: The Three Core Components**

The extension is built on a standard and robust three-component model, where each component has a distinct role and runs in a separate, isolated environment.

*   **The Background Script (`src/background/`): The Persistent Brain**
    *   This is the central nervous system of the extension. It is a single, long-running script that starts when the browser launches and persists until it closes.
    *   **Responsibilities:** It manages all core logic, handles the extension's persistent state, communicates with the external AI backend, and acts as the central message router between all other components. It is the ultimate authority on the extension's rules and enabled status.

*   **The Popup Script (`src/popup/`): The Ephemeral User Interface**
    *   This component provides the UI that appears when the user clicks the extension's icon in the toolbar. It consists of HTML, CSS, and TypeScript.
    *   **Responsibilities:** Its sole purpose is to display information to the user and capture their input. It is responsible for rendering the on/off switch and the custom whitelist/blacklist for the currently active website. It is designed to be "dumb," meaning it holds very little logic and defers all significant work to the Background Script. Its entire state is reloaded from scratch every time it is opened.

*   **The Content Script (`src/content/`): The On-Page Worker**
    *   This script is injected directly into the web pages of supported sites (like youtube.com, twitter.com, etc.).
    *   **Responsibilities:** It is the "hands" of the extension. It actively observes the webpage's DOM for changes, detects content elements, and communicates them to the Background Script for analysis. Upon receiving commands back from the Background Script, it performs the actual DOM manipulation (hiding or modifying elements).

---

### **2. State Management: A Three-Tier Hierarchy**

State is not managed in one central location but is intelligently distributed across the components based on its purpose and required lifecycle.

*   **Tier 1: Persistent Global State (The Single Source of Truth)**
    *   **Owner:** The **Background Script**, specifically the `StateManager` class (`src/background/managers/StateManager.ts`).
    *   **State Owned:** The `ExtensionState` object, which contains the global `extensionEnabled` boolean and the `profiles: Profile[]` array. This array of `Profile` objects is the definitive store for all filtering rules.
    *   **Storage Mechanism:** This state is **persistent**. The `StateManager` is responsible for serializing it and saving it to **`chrome.storage.local`**. This ensures all user settings and custom rules are preserved between browser sessions.

*   **Tier 2: Ephemeral UI State**
    *   **Owner:** The **Popup Script**, specifically the `State` class (`src/popup/state.ts`).
    *   **State Owned:** The `PopupState` object, containing `hostname`, `siteSettings`, and `isLoading`. This is temporary information needed *only* to render the UI for the currently active tab.
    *   **Storage Mechanism:** This state is **ephemeral** and exists only in the popup's memory. It is completely destroyed when the popup is closed. It is **not** saved to `chrome.storage`.

*   **Tier 3: Ephemeral Runtime State**
    *   **Owner:** The **Content Script**.
    *   **State Owned:** This is not a single object but a collection of runtime data necessary for the script to function on a live page. This includes the list of detected grid elements managed by `GridDetector`, the cache of content fingerprints, and the set of currently hidden DOM elements.
    *   **Storage Mechanism:** This is also **ephemeral**, existing only in memory for the lifecycle of the webpage. When the tab is closed or navigates away, this state is destroyed.

#### **The "Hidden Profile" Abstraction**

Crucially, while the user only experiences a "Simple Mode" UI, the persistent state is stored using the flexible `Profile` structure. For a given site like `youtube.com`, there exists a single, default `Profile` object. The "custom lists" the user edits in the popup are, behind the scenes, modifications to the `customWhitelist` and `customBlacklist` arrays of that specific default `Profile` object. This makes the system easy to extend back to a full multi-profile system in the future.

---

### **3. Communication Architecture**

Communication is handled via a two-layer system designed for the browser extension environment.

*   **Layer 1: Inter-Component Message Passing**
    *   **Mechanism:** `chrome.runtime.sendMessage`. This is the official, asynchronous API for sending messages between the isolated components (Background ↔ Popup, Background ↔ Content).
    *   **Implementation:** A message is a plain object with a `type` string that acts as a command. The `MessageRouter` in the background listens for all incoming messages and delegates them to the appropriate handler function in the `BackgroundController`.

*   **Layer 2: Intra-Component Event Bus**
    *   **Mechanism:** A custom `EventBus` class (`src/background/core/EventBus.ts`).
    *   **Purpose:** To decouple modules *within* the Background Script. For example, when the `StateManager` finishes saving a state change, it doesn't directly call other modules. Instead, it emits a `STATE_CHANGED` event on the Event Bus. Other modules, like the `BackgroundController`, can subscribe to this event and react accordingly. This promotes a clean, modular internal architecture.

---

### **4. Message Types: The Extension's API**

The following messages, defined in `src/shared/constants.ts`, form the API between the components.

| Message Type              | Direction                      | Purpose & Context                                                                                                                                              |
| ------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`EXTENSION_TOGGLED`**   | `Popup` -> `Background`        | Sent when the user clicks the global on/off switch. The Background updates its state and then broadcasts `ENABLE` or `DISABLE` commands to all Content Scripts. |
| **`GET_SITE_SETTINGS`**   | `Popup` -> `Background`        | Sent by the Popup when it opens. It includes the hostname of the active tab. The Background finds the corresponding default profile and returns its rules.   |
| **`UPDATE_CUSTOM_LISTS`** | `Popup` -> `Background`        | Sent by the Popup when the user adds or removes a word. It contains the hostname and the new custom lists to be saved to the site's default profile.    |
| **`ANALYZE_GRID_STRUCTURE`**| `Content` -> `Background`      | The primary message from the Content Script. It contains the text and structural data of newly detected content on the page, ready for AI analysis.         |
| **`HIDE_GRID_CHILDREN`**  | `Background` -> `Content`      | The response to an analysis request. Sent from the Background after the AI returns its verdict. It contains a list of element IDs for the Content Script to hide. |
| **`ENABLE` / `DISABLE`**  | `Background` -> `Content`      | Global commands broadcast to all tabs. `ENABLE` tells the Content Script to start observing the DOM; `DISABLE` tells it to stop and revert any changes. |

---

### **5. End-to-End Flow Analysis**

#### **Flow 1: The Content Analysis Cycle (Hiding an Element)**

This sequence describes the core functionality of the extension.

1.  **Detection (Content Script):** A user scrolls on a supported website, and new content elements are added to the page. The `DOMObserver` detects these changes and triggers the `GridDetector` to identify the new elements, assigning them unique IDs.
2.  **Request (Content -> Background):** The Content Script bundles the text and metadata of these new elements into a `GridStructure` object and asynchronously sends an `ANALYZE_GRID_STRUCTURE` message to the Background Script.
3.  **Rule Aggregation (Background Script):** The `BackgroundController` receives the message. It determines the hostname from the sender's tab URL and asks the `StateManager` for the active rules for that site. The `StateManager` finds the relevant default profile and combines its `default` and `custom` whitelists and blacklists.
4.  **AI Analysis (Background -> External API):** The `BackgroundController` makes an asynchronous `fetch` request to the external AI API, sending the content (`GridStructure`) and the aggregated rules. The Background Script's execution "pauses" here, allowing it to handle other messages.
5.  **Verdict (External API -> Background):** The AI API responds with a list of element IDs that match the blacklist criteria.
6.  **Command (Background -> Content):** When the `fetch` request completes, the `BackgroundController` sends a `HIDE_GRID_CHILDREN` message back to the original Content Script tab, containing the list of IDs to hide.
7.  **Action (Content Script):** The Content Script receives the command. Its `ElementEffects` module performs the DOM manipulation, hiding the specified elements from view and displaying a toast notification to the user.

#### **Flow 2: The User Configuration Cycle (Adding a Block Word)**

This sequence describes how a user's settings are captured and persisted.

1.  **Initialization (Popup -> Background):** The user clicks the extension icon, opening the Popup. The `PopupController` immediately determines the active tab's hostname and sends a `GET_SITE_SETTINGS` message to the Background Script.
2.  **State Transfer (Background -> Popup):** The Background Script's `StateManager` finds the default `Profile` for that hostname, packages its rules into a `SiteSettings` object, and sends it back to the Popup. The Popup stores this in its ephemeral `PopupState`.
3.  **UI Rendering (Popup):** The `UI` class renders the view based on the received `siteSettings`, displaying the user's custom lists.
4.  **User Input (Popup):** The user types a new word into the "Content to Block" input and submits it.
5.  **State Update (Popup -> Background):** The `PopupController` updates its local `PopupState` to immediately reflect the change in the UI. It then sends an `UPDATE_CUSTOM_LISTS` message to the Background, containing the hostname and the complete, updated custom blacklist.
6.  **Persistence (Background Script):** The `BackgroundController` instructs the `StateManager` to handle the update. The `StateManager` finds the correct default `Profile` object in its main `profiles` array, overwrites the `customBlacklist` with the new one, and saves the entire `profiles` array back to `chrome.storage.local`. This change is now permanent.
7.  **Decoupled Announcement (Internal Event Bus):** After successfully saving, the `StateManager` emits a `STATE_CHANGED` event on the internal Event Bus to announce that the rules have changed, allowing other potential background modules to react without being directly coupled to it.