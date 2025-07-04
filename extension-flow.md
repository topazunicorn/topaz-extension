Tab Change and Content Detection in TopazBlock Extension

The TopazBlock extension uses multiple detection mechanisms to identify and process content changes in tabs. Let me explain the different listeners and their execution order in various scenarios.

## Key Components

1. **Background Script Tab Listener**
2. **Content Script Mutation Observer**
3. **Navigation API Listener (for SPAs)**
4. **Transition Observer**

## Scenarios and Execution Order

### Scenario 1: New Tab / Initial Page Load

**Order of Execution:**

1. **Background Script Detection**:
   ```js
   chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
     // Detects tab URL and status changes
     if (changeInfo.status === "loading" || urlHasChanged) {
       // Identifies as "new_tab" navigation type
       initializeTabWithRetry(tabId, config, tab.url);
     }
   });
   ```

2. **Content Script Initialization**:
   ```js
   function handleInitialize(message, sendResponse) {
     // Called when background sends Initialize message
     handleInitialExtraction(message.config);
     sendResponse(createResponse(true, "Initialize started"));
   }
   ```

3. **Document Ready Check**:
   ```js
   async function handleInitialExtraction(config = null) {
     if (document.readyState !== "complete") {
       // Wait for document to be fully loaded
       window.addEventListener("load", () => {
         handleInitialExtraction(config);
       }, { once: true });
       return;
     }
     // Continue with content extraction
   }
   ```

4. **Grid Detection and Analysis**:
   ```js
   gridTracker.findAllGridContainers();
   const blurredCount = gridTracker.blurAllGridElements();
   const gridStructure = gridTracker.getGridJSON();
   sendGridStructureForAnalysis(gridStructure, command);
   ```

5. **Start Mutation Observer**:
   ```js
   function handleHideGridChildren(message, sendResponse) {
     // After API responds with hiding instructions
     gridTracker.clearAllBlurs();
     startObserving(); // Start monitoring DOM changes
   }
   ```

### Scenario 2: Same-Site Navigation (URL change within same domain)

**Order of Execution:**

1. **Background Script Detection**:
   ```js
   if (navigationType === "same_site_navigation") {
     console.log("[Topaz] Extraction pipeline: SKIPPED (same-site navigation)");
     // No extraction is triggered for same-site navigation
   }
   ```

2. **Navigation API Listener** (for SPAs):
   ```js
   function setupSPANavigationListener() {
     if ("navigation" in window) {
       navigation.addEventListener("navigate", (event) => {
         // Detects SPA navigation even when background doesn't
         const runInitialExtraction = () => {
           handleInitialExtraction();
         };
         setTimeout(runInitialExtraction, 0);
       });
     }
   }
   ```

3. **Extraction Process**:
   - If detected by the Navigation API, follows the same extraction process as in Scenario 1 (steps 3-5)
   - If not detected, relies on Mutation Observer to detect new content

### Scenario 3: Content Changes (without URL changes)

**Order of Execution:**

1. **Mutation Observer Detection**:
   ```js
   function startObserving() {
     contentObserver = new MutationObserver(handleMutation);
     const observerConfig = {
       childList: true,
       subtree: true,
       attributes: true,
       attributeFilter: ["id", "src", "href", "data-topaz-state"],
       characterData: true,
     };
     contentObserver.observe(document.body, observerConfig);
   }
   ```

2. **Mutation Processing with Debounce**:
   ```js
   function handleMutation(mutationsList, observer) {
     clearTimeout(window.topazMutationTimeout);
     window.topazMutationTimeout = setTimeout(() => {
       processMutations(mutationsList, gridCountBefore);
     }, 100); // 100ms debounce
   }
   ```

3. **Detect New Content**:
   ```js
   function processMutations(mutationsList, gridCountBefore) {
     // Ignore class changes on blurred elements
     const relevantMutations = mutationsList.filter((mutation) => {
       if (mutation.type === "attributes" && 
           mutation.attributeName === "class" && 
           mutation.target.classList.contains("topaz-element-blurred")) {
         return false;
       }
       return true;
     });

     // Find new grids and children
     gridTracker.findAllGridContainers();
     // Identify changes and build grid structure
   }
   ```

4. **Process Only New Content**:
   ```js
   // Only send new elements for analysis
   if (gridStructure.length > 0) {
     sendGridStructureForAnalysis(analysisData, command);
   }
   ```

### Scenario 4: Initial Loading of Dynamic Content

For sites that load content dynamically after the initial page load:

1. **Transition Observer** (temporary observer for initial content load):
   ```js
   async function observeAndExtractOnTransition(config) {
     const transitionObserver = new MutationObserver((mutations, observer) => {
       let isSignificantChange = false;
       // Detect if a significant number of nodes were added
       if (totalNodesChanged > 100 || specific conditions) {
         isSignificantChange = true;
       }
       
       if (isSignificantChange) {
         observer.disconnect();
         handleInitialExtraction(config);
       }
     });
     
     // Safety timeout to ensure something happens
     setTimeout(() => {
       transitionObserver.disconnect();
       handleInitialExtraction(config);
     }, 3000);
   }
   ```

## Interaction Between Components

Here's how these systems interact:

1. **Background → Content Initialization**:
   - Background script detects tab changes
   - Sends "Initialize" message to content script
   - Content script begins extraction process

2. **Content Script → Background → API → Content**:
   - Content script identifies content structure
   - Sends to background script for API processing
   - Background relays hiding instructions back to content
   - Content script applies changes and begins observing

3. **Independent SPA Detection**:
   - Navigation API provides backup detection for SPAs
   - Works even when background script doesn't detect URL changes

## Special Handling for Different Types of Changes

1. **Page Refresh/New Tab**: Full extraction process triggered by background script
2. **SPA Navigation**: Detected by Navigation API in content script
3. **Same Domain Navigation**: 
   - If URL structure changes significantly: Background triggers extraction
   - If only parameters change: Often skipped by background but caught by Navigation API
4. **Dynamic Content**: Captured by Mutation Observer after initial setup


