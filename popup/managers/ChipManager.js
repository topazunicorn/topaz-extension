import { LIST_TYPES, CHIP_STATES } from '../core/constants.js';

export class ChipManager {
  constructor(eventBus) {
    this.eventBus = eventBus;
  }

  /**
   * Update chips in the main view
   * @param {Object} chipsData - Contains whitelist, blacklist arrays and chipStates map
   * @param {Object} elements - DOM elements for whitelist/blacklist chips containers
   */
  updateMainViewChips(chipsData, elements) {
    // Update whitelist chips
    if (elements.whitelistChips && chipsData.whitelist) {
      this.renderChips(
        elements.whitelistChips, 
        chipsData.whitelist, 
        LIST_TYPES.WHITELIST, 
        chipsData.chipStates
      );
    }

    // Update blacklist chips
    if (elements.blacklistChips && chipsData.blacklist) {
      this.renderChips(
        elements.blacklistChips, 
        chipsData.blacklist, 
        LIST_TYPES.BLACKLIST, 
        chipsData.chipStates
      );
    }
  }

  /**
   * Render chips in a container
   * @param {HTMLElement} container - Container element
   * @param {Array<string>} items - Array of chip items
   * @param {string} listType - LIST_TYPES.WHITELIST or LIST_TYPES.BLACKLIST
   * @param {Map} chipStates - Map of item states
   */
  renderChips(container, items, listType, chipStates = new Map()) {
    container.innerHTML = '';
    
    items.forEach(item => {
      const chipElement = this.createChipElement(item, listType, chipStates);
      if (chipElement) {
        container.appendChild(chipElement);
      }
    });

    // Set up event listeners for the container
    this.setupMainViewChipListeners(container, listType);
  }

  /**
   * Create a chip element from template
   * @param {string} item - Chip text content
   * @param {string} listType - LIST_TYPES.WHITELIST or LIST_TYPES.BLACKLIST
   * @param {Map} chipStates - Map of item states
   * @returns {DocumentFragment|null} - Cloned chip element or null
   */
  createChipElement(item, listType, chipStates = new Map()) {
    const chipTemplate = document.getElementById('chipTemplate');
    if (!chipTemplate) {
      console.error('Chip template not found');
      return null;
    }

    // Clone the template
    const chipElement = chipTemplate.content.cloneNode(true);
    
    // Get elements from the cloned template
    const chip = chipElement.querySelector('.chip');
    const chipText = chipElement.querySelector('.chip-text');
    
    if (!chip || !chipText) {
      console.error('Chip template structure invalid');
      return null;
    }
    
    // Set the chip state and class
    const chipState = chipStates.get(item) || CHIP_STATES.DEFAULT;
    if (chipState === CHIP_STATES.SELECTED) {
      chip.classList.add('selected');
    }
    
    // Set data attributes
    chip.dataset.item = item;
    chip.dataset.listType = listType;
    
    // Set text content and tooltip
    chipText.textContent = item;
    chip.title = item; // Show full text in tooltip
    
    return chipElement;
  }

  /**
   * Set up event listeners for main view chips
   * @param {HTMLElement} container - Chips container
   * @param {string} listType - LIST_TYPES.WHITELIST or LIST_TYPES.BLACKLIST
   */
  setupMainViewChipListeners(container, listType) {
    // Use event delegation for better performance
    container.addEventListener('click', (e) => {
      const chip = e.target.closest('.chip');
      if (!chip) return;

      const item = chip.dataset.item;
      if (!item) return;

      // Emit event for chip removal (entire chip is clickable for deletion)
      this.eventBus.emit('USER_PROFILE_UPDATED', { 
        action: 'removeChip',
        item,
        listType 
      });
    });
  }

  /**
   * Render edit view chips (simpler structure, no templates)
   * @param {HTMLElement} container - Container element
   * @param {Array<string>} items - Array of chip items
   */
  renderEditChips(container, items) {
    container.innerHTML = '';
    
    items.forEach((item, index) => {
      const chip = this.createEditChipElement(item, index);
      container.appendChild(chip);
    });
  }

  /**
   * Create an edit view chip element
   * @param {string} item - Chip text content
   * @param {number} index - Index in the list
   * @returns {HTMLElement} - Chip element
   */
  createEditChipElement(item, index) {
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.dataset.index = index;
    chip.title = item; // Show full text in tooltip
    chip.innerHTML = `<span class="chip-text">${item}</span>`;
    return chip;
  }

  /**
   * Set up event listeners for edit view chips
   * @param {HTMLElement} whitelistContainer - Whitelist chips container
   * @param {HTMLElement} blacklistContainer - Blacklist chips container
   * @param {Function} onRemove - Callback for chip removal (listType, index)
   */
  setupEditViewChipListeners(whitelistContainer, blacklistContainer, onRemove) {
    // Use event delegation for chip removal
    if (whitelistContainer) {
      whitelistContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (chip?.dataset.index !== undefined) {
          const index = parseInt(chip.dataset.index);
          onRemove('whitelist', index);
        }
      });
    }
    
    if (blacklistContainer) {
      blacklistContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (chip?.dataset.index !== undefined) {
          const index = parseInt(chip.dataset.index);
          onRemove('blacklist', index);
        }
      });
    }
  }

  /**
   * Add chip animation effects
   * @param {HTMLElement} chip - Chip element to animate
   * @param {string} animationType - 'add' or 'remove'
   */
  animateChip(chip, animationType) {
    if (!chip) return;

    if (animationType === 'add') {
      chip.style.opacity = '0';
      chip.style.transform = 'scale(0.8)';
      
      // Trigger animation
      requestAnimationFrame(() => {
        chip.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
        chip.style.opacity = '1';
        chip.style.transform = 'scale(1)';
      });
    } else if (animationType === 'remove') {
      chip.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      chip.style.opacity = '0';
      chip.style.transform = 'scale(0.8)';
      
      // Remove after animation
      setTimeout(() => {
        chip.remove();
      }, 200);
    }
  }

  /**
   * Highlight chips based on search/filter
   * @param {HTMLElement} container - Chips container
   * @param {string} searchTerm - Search term to highlight
   */
  highlightChips(container, searchTerm) {
    if (!container || !searchTerm) {
      // Clear all highlights
      const chips = container.querySelectorAll('.chip');
      chips.forEach(chip => chip.classList.remove('highlighted'));
      return;
    }

    const chips = container.querySelectorAll('.chip');
    const lowerSearchTerm = searchTerm.toLowerCase();

    chips.forEach(chip => {
      const chipText = chip.querySelector('.chip-text')?.textContent || '';
      const isMatch = chipText.toLowerCase().includes(lowerSearchTerm);
      
      chip.classList.toggle('highlighted', isMatch);
    });
  }

  /**
   * Get all chip items from a container
   * @param {HTMLElement} container - Chips container
   * @returns {Array<string>} - Array of chip text contents
   */
  getChipItems(container) {
    if (!container) return [];
    
    const chips = container.querySelectorAll('.chip');
    return Array.from(chips).map(chip => {
      const chipText = chip.querySelector('.chip-text');
      return chipText ? chipText.textContent : '';
    }).filter(text => text.length > 0);
  }

  /**
   * Count chips in a container
   * @param {HTMLElement} container - Chips container
   * @returns {number} - Number of chips
   */
  getChipCount(container) {
    if (!container) return 0;
    return container.querySelectorAll('.chip').length;
  }

  /**
   * Clear all chips from a container
   * @param {HTMLElement} container - Chips container
   * @param {boolean} animate - Whether to animate the removal
   */
  clearChips(container, animate = false) {
    if (!container) return;

    if (animate) {
      const chips = container.querySelectorAll('.chip');
      chips.forEach((chip, index) => {
        setTimeout(() => {
          this.animateChip(chip, 'remove');
        }, index * 50); // Stagger the animations
      });
      
      // Clear container after all animations
      setTimeout(() => {
        container.innerHTML = '';
      }, chips.length * 50 + 200);
    } else {
      container.innerHTML = '';
    }
  }

  /**
   * Validate chip content before adding
   * @param {string} item - Item to validate
   * @returns {Object} - {valid: boolean, error?: string}
   */
  validateChipItem(item) {
    if (!item || typeof item !== 'string') {
      return { valid: false, error: 'Item must be a non-empty string' };
    }

    const trimmed = item.trim();
    if (trimmed.length === 0) {
      return { valid: false, error: 'Item cannot be empty' };
    }

    if (trimmed.length > 100) {
      return { valid: false, error: 'Item must be 100 characters or less' };
    }

    // Check for invalid characters (optional)
    const invalidChars = /[<>]/;
    if (invalidChars.test(trimmed)) {
      return { valid: false, error: 'Item contains invalid characters' };
    }

    return { valid: true };
  }
} 