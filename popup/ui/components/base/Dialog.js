import { Component } from './Component.js';

/**
 * Reusable Dialog component for modals, confirmations, and alerts
 */
export class Dialog extends Component {
  constructor(eventBus) {
    super(eventBus);
    this.activeDialogs = new Map();
    this.dialogStack = [];
  }
  
  createElement() {
    // Dialog creates elements dynamically, return null for base element
    return null;
  }
  
  /**
   * Show a dialog with the given configuration
   */
  show(config) {
    // Handle close action
    if (config.action === 'close' && config.id) {
      this.close(config.id);
      return;
    }
    
    const {
      id = this.generateId(),
      type = 'default', // 'default', 'error', 'confirm', 'custom'
      title = '',
      message = '',
      content = null, // HTML content for custom dialogs
      buttons = [],
      onClose = null,
      closeOnOverlay = true,
      closeOnEscape = true,
      className = '',
      data = {}
    } = config;
    
    // Create dialog element
    const dialogElement = this.createDialogElement({
      id, type, title, message, content, buttons, className, data
    });
    
    // Store dialog info
    const dialogInfo = {
      id,
      element: dialogElement,
      config,
      onClose
    };
    
    this.activeDialogs.set(id, dialogInfo);
    this.dialogStack.push(id);
    
    // Add to DOM
    document.body.appendChild(dialogElement);
    
    // Set up event handlers
    this.setupDialogEventHandlers(dialogInfo, closeOnOverlay, closeOnEscape);
    
    // Show with animation
    requestAnimationFrame(() => {
      dialogElement.classList.add('visible');
    });
    
    return id;
  }
  
  /**
   * Close a specific dialog or the top dialog
   */
  close(dialogId = null) {
    console.log('🔍 [DIALOG] dialogStack before length access:', this.dialogStack);
    const id = dialogId || this.dialogStack[this.dialogStack.length - 1];
    const dialogInfo = this.activeDialogs.get(id);
    
    if (!dialogInfo) return;
    
    const { element, onClose } = dialogInfo;
    
    // Hide with animation
    element.classList.remove('visible');
    
    // Remove after animation
    setTimeout(() => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
      
      // Clean up
      this.activeDialogs.delete(id);
      this.dialogStack = this.dialogStack.filter(did => did !== id);
      
      // Call onClose callback
      if (onClose) {
        onClose();
      }
    }, 300);
  }
  
  /**
   * Close all dialogs
   */
  closeAll() {
    const dialogIds = [...this.dialogStack];
    dialogIds.forEach(id => this.close(id));
  }
  
  /**
   * Create dialog DOM element
   */
  createDialogElement(options) {
    const { id, type, title, message, content, buttons, className, data } = options;
    
    // Create overlay
    const overlay = document.createElement('div');
    overlay.className = `dialog-overlay ${className}`;
    overlay.dataset.dialogId = id;
    
    // Create dialog container
    const dialog = document.createElement('div');
    dialog.className = `dialog ${type}-dialog`;
    
    // Add header if title exists
    if (title) {
      const header = this.createDialogHeader(title, id);
      dialog.appendChild(header);
    }
    
    // Add content
    const contentElement = this.createDialogContent(message, content);
    dialog.appendChild(contentElement);
    
    // Add buttons if provided
          console.log('🔍 [DIALOG] buttons before length check:', buttons);
      if (buttons && buttons.length > 0) {
      const footer = this.createDialogFooter(buttons, id);
      dialog.appendChild(footer);
    }
    
    // Add data attributes
    if (data) {
      Object.entries(data).forEach(([key, value]) => {
        dialog.dataset[key] = value;
      });
    }
    
    overlay.appendChild(dialog);
    return overlay;
  }
  
  /**
   * Create dialog header
   */
  createDialogHeader(title, dialogId) {
    const header = document.createElement('div');
    header.className = 'dialog-header';
    
    const titleElement = document.createElement('h3');
    titleElement.className = 'dialog-title';
    titleElement.textContent = title;
    
    const closeButton = document.createElement('button');
    closeButton.className = 'dialog-close';
    closeButton.innerHTML = '×';
    closeButton.onclick = () => this.close(dialogId);
    
    header.appendChild(titleElement);
    header.appendChild(closeButton);
    
    return header;
  }
  
  /**
   * Create dialog content
   */
  createDialogContent(message, content) {
    const contentElement = document.createElement('div');
    contentElement.className = 'dialog-content';
    
    if (content) {
      // Custom HTML content
      if (typeof content === 'string') {
        contentElement.innerHTML = content;
      } else if (content instanceof Node) {
        contentElement.appendChild(content);
      }
    } else if (message) {
      // Simple message
      const messageElement = document.createElement('p');
      messageElement.className = 'dialog-message';
      messageElement.textContent = message;
      contentElement.appendChild(messageElement);
    }
    
    return contentElement;
  }
  
  /**
   * Create dialog footer with buttons
   */
  createDialogFooter(buttons, dialogId) {
    const footer = document.createElement('div');
    footer.className = 'dialog-footer';
    
    buttons.forEach(buttonConfig => {
      const button = document.createElement('button');
      button.className = `dialog-button ${buttonConfig.primary ? 'primary' : ''} ${buttonConfig.className || ''}`;
      button.textContent = buttonConfig.text;
      
      if (buttonConfig.onClick) {
        button.onclick = () => {
          const result = buttonConfig.onClick();
          // Close dialog if onClick returns true or undefined
          if (result !== false) {
            this.close(dialogId);
          }
        };
      } else {
        button.onclick = () => this.close(dialogId);
      }
      
      footer.appendChild(button);
    });
    
    return footer;
  }
  
  /**
   * Set up event handlers for dialog
   */
  setupDialogEventHandlers(dialogInfo, closeOnOverlay, closeOnEscape) {
    const { id, element } = dialogInfo;
    
    // Click outside to close
    if (closeOnOverlay) {
      element.addEventListener('click', (e) => {
        if (e.target === element) {
          this.close(id);
        }
      });
    }
    
    // Escape key to close
    if (closeOnEscape) {
      const escapeHandler = (e) => {
        console.log('🔍 [DIALOG] dialogStack before escape key length access:', this.dialogStack);
        if (e.key === 'Escape' && this.dialogStack[this.dialogStack.length - 1] === id) {
          this.close(id);
          document.removeEventListener('keydown', escapeHandler);
        }
      };
      document.addEventListener('keydown', escapeHandler);
      
      // Store handler for cleanup
      dialogInfo.escapeHandler = escapeHandler;
    }
  }
  
  /**
   * Generate unique dialog ID
   */
  generateId() {
    return `dialog_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Show error dialog
   */
  showError(title, message, onClose = null) {
    return this.show({
      type: 'error',
      title,
      message,
      buttons: [{ text: 'OK', primary: true }],
      onClose
    });
  }
  
  /**
   * Show confirmation dialog
   */
  showConfirm(title, message, onConfirm = null, onCancel = null) {
    return this.show({
      type: 'confirm',
      title,
      message,
      buttons: [
        {
          text: 'Cancel',
          onClick: () => {
            if (onCancel) onCancel();
            return true;
          }
        },
        {
          text: 'OK',
          primary: true,
          onClick: () => {
            if (onConfirm) onConfirm();
            return true;
          }
        }
      ]
    });
  }
  
  /**
   * Show custom dialog
   */
  showCustom(config) {
    return this.show({ ...config, type: 'custom' });
  }
  
  /**
   * Update dialog content
   */
  updateDialog(dialogId, updates) {
    const dialogInfo = this.activeDialogs.get(dialogId);
    if (!dialogInfo) return;
    
    const { element } = dialogInfo;
    const dialog = element.querySelector('.dialog');
    
    if (updates.title) {
      const titleElement = dialog.querySelector('.dialog-title');
      if (titleElement) {
        titleElement.textContent = updates.title;
      }
    }
    
    if (updates.message) {
      const messageElement = dialog.querySelector('.dialog-message');
      if (messageElement) {
        messageElement.textContent = updates.message;
      }
    }
    
    if (updates.content) {
      const contentElement = dialog.querySelector('.dialog-content');
      if (contentElement) {
        contentElement.innerHTML = '';
        if (typeof updates.content === 'string') {
          contentElement.innerHTML = updates.content;
        } else if (updates.content instanceof Node) {
          contentElement.appendChild(updates.content);
        }
      }
    }
  }
  
  /**
   * Check if any dialogs are open
   */
  hasOpenDialogs() {
    return this.activeDialogs.size > 0;
  }
  
  /**
   * Get active dialog count
   */
  getDialogCount() {
    return this.activeDialogs.size;
  }
  
  /**
   * Destroy component
   */
  destroy() {
    this.closeAll();
    super.destroy();
  }
} 