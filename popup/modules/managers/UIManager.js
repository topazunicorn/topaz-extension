import { DOMUtils } from '../utils/DOMUtils.js';
import { NumberUtils } from '../utils/NumberUtils.js';
import { LIST_TYPES, CHIP_STATES } from '../utils/constants.js';

export class UIManager {
  constructor(state) {
    this.state = state;
  }

  /**
   * Temporarily disable all transitions to prevent visual flashing during initialization
   */
  disableTransitions() {
    const style = document.createElement('style');
    style.id = 'topaz-disable-transitions';
    style.textContent = `
      .toggle-button,
      .customization-toggle,
      .toggle-slider,
      .tab-button,
      .chip,
      .stat-number,
      * {
        transition: none !important;
        animation: none !important;
      }
    `;
    document.head.appendChild(style);
  }

  /**
   * Re-enable transitions after initialization
   */
  enableTransitions() {
    const style = document.getElementById('topaz-disable-transitions');
    if (style) {
      style.remove();
    }
  }
  
  async initializeUI() {
    // Disable transitions during initialization to prevent visual flashing
    this.disableTransitions();

    this.state.elements = {
      enableToggle: document.getElementById("enableToggle"),
      toggleStatus: document.getElementById("toggleStatus"),
      blockedCountEl: document.getElementById("blockedCount"),
      totalBlockedEl: document.getElementById("totalBlocked"),
      blockedItemsList: document.getElementById("blockedItemsList"),
      refreshButton: document.getElementById("refreshBlockedItems"),
      versionNumber: document.getElementById("versionNumber"),
      logo: document.querySelector(".logo"),
      whitelistTab: document.getElementById("whitelistTab"),
      blacklistTab: document.getElementById("blacklistTab"),
      whitelistContent: document.getElementById("whitelistContent"),
      blacklistContent: document.getElementById("blacklistContent"),
      whitelistChips: document.getElementById("whitelistChips"),
      blacklistChips: document.getElementById("blacklistChips"),
      addItemInput: document.getElementById("addItemInput"),
      customizationToggle: document.getElementById("customizationToggle"),
      tabsContainer: document.getElementById("tabsContainer"),

      submitButton: document.getElementById("submitButton"),
      clearButton: document.getElementById("clearButton"),
    };

    // Set version number from manifest
    if (this.state.elements.versionNumber) {
      const manifest = chrome.runtime.getManifest();
      this.state.elements.versionNumber.textContent = `v${manifest.version}`;
    }

    // Set logo source
    if (this.state.elements.logo) {
      this.state.elements.logo.src = chrome.runtime.getURL("topaz.svg");
    }

    // Set initial UI state
    this.updateToggleUI();
    this.updateCustomizationToggleUI();
    this.updateTabsUI();

    // Re-enable transitions after a brief delay to ensure all initial updates are complete
    setTimeout(() => {
      this.enableTransitions();
    }, 50);
  }

  updateToggleUI() {
    if (!this.state.elements.enableToggle || !this.state.elements.toggleStatus) return;

    if (this.state.isExtensionEnabled) {
      this.state.elements.enableToggle.className = "toggle-button enabled";
      this.state.elements.toggleStatus.textContent = "enabled";
    } else {
      this.state.elements.enableToggle.className = "toggle-button disabled";
      this.state.elements.toggleStatus.textContent = "disabled";
    }
  }

  updateCustomizationToggleUI() {
    if (!this.state.elements.customizationToggle || !this.state.elements.tabsContainer) return;

    // Default to enabled if not set
    const isCustomizationEnabled = this.state.isCustomizationEnabled !== false;

    if (isCustomizationEnabled) {
      this.state.elements.customizationToggle.classList.add("enabled");
      this.state.elements.tabsContainer.classList.remove("disabled");
    } else {
      this.state.elements.customizationToggle.classList.remove("enabled");
      this.state.elements.tabsContainer.classList.add("disabled");
    }
  }

  updateStatsUI() {
    // Update stats in main popup
    if (this.state.elements.blockedCountEl && this.state.elements.totalBlockedEl) {
      const currentSiteCount = NumberUtils.parseNumberFromElement(this.state.elements.blockedCountEl);
      const currentTotalCount = NumberUtils.parseNumberFromElement(this.state.elements.totalBlockedEl);

      NumberUtils.animateNumber(this.state.elements.blockedCountEl, currentSiteCount, this.state.siteStats.totalBlocked);
      NumberUtils.animateNumber(this.state.elements.totalBlockedEl, currentTotalCount, this.state.globalStats.totalBlocked);
    }
  }

  updateBlockedItemsUI() {
    if (!this.state.elements.blockedItemsList) return;

    if (this.state.blockedItems.length === 0) {
      this.state.elements.blockedItemsList.innerHTML = '<div class="no-items-message">No items blocked yet</div>';
      return;
    }

    const itemsHTML = this.state.blockedItems
      .map((item) => {
        const itemText = typeof item === "string" ? item : item.text;
        const itemId = typeof item === "string" ? null : item.id;
        const truncatedText = itemText.length > 100 ? itemText.substring(0, 100) + "..." : itemText;

        return `
          <div class="blocked-item">
            <div class="blocked-item-text">${DOMUtils.escapeHtml(truncatedText)}</div>
          </div>
        `;
      })
      .join("");

    this.state.elements.blockedItemsList.innerHTML = itemsHTML;

    // Add event listeners to undo buttons
    setTimeout(() => {
      const undoButtons = this.state.elements.blockedItemsList.querySelectorAll(".undo-button");
      undoButtons.forEach((button) => {
        button.addEventListener("click", (e) => {
          e.stopPropagation();
          const itemId = button.getAttribute("data-item-id");
          if (itemId) {
            this.handleUndoClick(itemId);
          }
        });
      });
    }, 50);
  }

  updateTabsUI() {
    // Update tab button states
    if (this.state.elements.whitelistTab && this.state.elements.blacklistTab) {
      this.state.elements.whitelistTab.classList.toggle("active", this.state.activeTab === LIST_TYPES.WHITELIST);
      this.state.elements.blacklistTab.classList.toggle("active", this.state.activeTab === LIST_TYPES.BLACKLIST);
    }

    // Update tab content visibility
    if (this.state.elements.whitelistContent && this.state.elements.blacklistContent) {
      this.state.elements.whitelistContent.classList.toggle("active", this.state.activeTab === LIST_TYPES.WHITELIST);
      this.state.elements.blacklistContent.classList.toggle("active", this.state.activeTab === LIST_TYPES.BLACKLIST);
    }

    // Update chips
    this.updateChips();

    // Update input placeholder
    if (this.state.elements.addItemInput) {
      const placeholderText = this.state.activeTab === LIST_TYPES.WHITELIST 
        ? "don't block this..." 
        : "block this...";
      this.state.elements.addItemInput.placeholder = placeholderText;
    }
  }



  updateChips() {
    const whitelistContainer = this.state.elements.whitelistChips;
    const blacklistContainer = this.state.elements.blacklistChips;

    if (whitelistContainer) {
      if (this.state.whitelist.length === 0) {
        whitelistContainer.innerHTML = '<div class="empty-list-message">No whitelist items</div>';
      } else {
        whitelistContainer.innerHTML = this.state.whitelist.map(item => this.createChipHTML(item, LIST_TYPES.WHITELIST)).join("");
        this.addChipEventListeners(whitelistContainer, LIST_TYPES.WHITELIST);
      }
    }

    if (blacklistContainer) {
      if (this.state.blacklist.length === 0) {
        blacklistContainer.innerHTML = '<div class="empty-list-message">No blacklist items</div>';
      } else {
        blacklistContainer.innerHTML = this.state.blacklist.map(item => this.createChipHTML(item, LIST_TYPES.BLACKLIST)).join("");
        this.addChipEventListeners(blacklistContainer, LIST_TYPES.BLACKLIST);
      }
    }
  }

  createChipHTML(item, listType) {
    const stateMap = this.state.getChipStates(listType);
    const state = stateMap.get(item) || CHIP_STATES.ORIGINAL;
    const stateClass = state !== CHIP_STATES.ORIGINAL ? ` ${state}` : '';

    return `
      <div class="chip${stateClass}" data-item="${DOMUtils.escapeHtml(item)}" data-list="${listType}" data-state="${state}">
        <span class="chip-text" title="${DOMUtils.escapeHtml(item)}">${DOMUtils.escapeHtml(item)}</span>
      </div>
    `;
  }

  addChipEventListeners(container, listType) {
    const chips = container.querySelectorAll(".chip");
    chips.forEach(chip => {
      const state = chip.getAttribute("data-state");

      // Only add click listeners to non-deleted chips
      if (state !== CHIP_STATES.DELETED) {
        chip.addEventListener("click", (e) => {
          e.stopPropagation();
          const item = chip.getAttribute("data-item");
          // This will be handled by the ListManager
          if (this.onChipClick) {
            this.onChipClick(item, listType);
          }
        });
      }
    });
  }

  showBlockedItemsLoading() {
    if (this.state.elements.blockedItemsList) {
      this.state.elements.blockedItemsList.innerHTML = '<div class="no-items-message">Loading blocked items...</div>';
    }
  }



  showClearConfirmation() {
    // Create confirmation popup if it doesn't exist
    if (!document.getElementById('clearConfirmationOverlay')) {
      const overlay = DOMUtils.createConfirmationOverlay(
        'clearConfirmationOverlay',
        'Clear Current List?',
        `This will remove all items from the current ${this.state.activeTab}. This action cannot be undone.`,
        'Clear'
      );
      document.body.appendChild(overlay);

      // Add event listeners
      document.getElementById('clearConfirmationOverlayCancel').addEventListener('click', () => this.hideClearConfirmation());
      document.getElementById('clearConfirmationOverlayConfirm').addEventListener('click', () => {
        if (this.onClearConfirm) {
          this.onClearConfirm();
        }
      });

      // Close on overlay click
      DOMUtils.addOverlayClickListener('clearConfirmationOverlay', () => this.hideClearConfirmation());
    }

    // Update the message to show current tab
    const message = document.querySelector('#clearConfirmationOverlay .confirmation-message');
    if (message) {
      message.textContent = `This will remove all items from the current ${this.state.activeTab}. This action cannot be undone.`;
    }

    // Show the popup
    DOMUtils.showOverlay('clearConfirmationOverlay');
  }

  hideClearConfirmation() {
    DOMUtils.hideOverlay('clearConfirmationOverlay');
  }

  updateAllUI() {
    this.updateToggleUI();
    this.updateCustomizationToggleUI();
    this.updateStatsUI();
    this.updateBlockedItemsUI();
    this.updateTabsUI();
  }

  // Callback setters for external handlers
  setChipClickHandler(handler) {
    this.onChipClick = handler;
  }

  setClearConfirmHandler(handler) {
    this.onClearConfirm = handler;
  }

  setCustomizationToggleHandler(handler) {
    this.onCustomizationToggle = handler;
  }
} 