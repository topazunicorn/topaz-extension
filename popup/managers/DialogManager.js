export class DialogManager {
  constructor() {
    this.currentDialog = null;
    this.pendingSaveRequests = new Map();
  }

  /**
   * Escape HTML text to prevent XSS attacks
   * @param {string} text - Text to escape
   * @returns {string} - Escaped HTML
   */
  static escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * Create error dialog from template
   * @param {string} title - Dialog title
   * @param {string} message - Error message
   * @returns {DocumentFragment|null} - Dialog element
   */
  createErrorDialogFromTemplate(title, message) {
    const template = document.getElementById('errorDialogTemplate');
    if (!template) {
      console.error('Error dialog template not found');
      return null;
    }
    
    const dialogElement = template.content.cloneNode(true);
    const titleElement = dialogElement.querySelector('.error-dialog-title');
    const messageElement = dialogElement.querySelector('.error-dialog-message');
    
    if (titleElement) titleElement.textContent = title;
    if (messageElement) messageElement.textContent = message;
    
    return dialogElement;
  }

  /**
   * Create confirmation dialog from template
   * @param {string} title - Dialog title
   * @param {string} message - Confirmation message
   * @param {string} confirmText - Confirm button text
   * @param {string} cancelText - Cancel button text
   * @returns {DocumentFragment|null} - Dialog element
   */
  createConfirmationDialogFromTemplate(title, message, confirmText = "OK", cancelText = "Cancel") {
    const template = document.getElementById('confirmationDialogTemplate');
    if (!template) {
      console.error('Confirmation dialog template not found');
      return null;
    }
    
    const dialogElement = template.content.cloneNode(true);
    const titleElement = dialogElement.querySelector('.confirmation-dialog-title');
    const messageElement = dialogElement.querySelector('.confirmation-dialog-message');
    const confirmButton = dialogElement.querySelector('.confirmation-dialog-confirm');
    const cancelButton = dialogElement.querySelector('.confirmation-dialog-cancel');
    
    if (titleElement) titleElement.textContent = title;
    if (messageElement) messageElement.textContent = message;
    if (confirmButton) confirmButton.textContent = confirmText;
    if (cancelButton) cancelButton.textContent = cancelText;
    
    return dialogElement;
  }

  /**
   * Show an error dialog using the HTML template
   * @param {string} title - The error dialog title
   * @param {string} message - The error message to display
   */
  showErrorDialog(title, message) {
    // Remove any existing error dialog
    this.removeExistingDialog('.confirmation-overlay.error-dialog');
    
    // Create new error dialog from template
    const errorDialog = this.createErrorDialogFromTemplate(title, message);
    if (!errorDialog) {
      console.error('Failed to create error dialog from template');
      return;
    }
    
    // Add error-dialog class for identification
    const overlay = errorDialog.querySelector('.confirmation-overlay');
    if (overlay) {
      overlay.classList.add('error-dialog');
    }
    
    // Add to DOM and set up handlers
    document.body.appendChild(errorDialog);
    this.setupErrorDialogHandlers();
  }

  /**
   * Show a confirmation dialog using the HTML template
   * @param {string} title - The confirmation dialog title
   * @param {string} message - The confirmation message to display
   * @param {string} confirmText - Text for the confirm button
   * @param {string} cancelText - Text for the cancel button
   * @returns {Promise<boolean>} Promise that resolves to true if confirmed, false if cancelled
   */
  showConfirmationDialog(title, message, confirmText = "OK", cancelText = "Cancel") {
    return new Promise((resolve) => {
      // Remove any existing confirmation dialog
      this.removeExistingDialog('.confirmation-overlay.confirmation-dialog');
      
      // Create new confirmation dialog from template
      const confirmationDialog = this.createConfirmationDialogFromTemplate(title, message, confirmText, cancelText);
      if (!confirmationDialog) {
        console.error('Failed to create confirmation dialog from template');
        resolve(false);
        return;
      }
      
      // Add confirmation-dialog class for identification
      const overlay = confirmationDialog.querySelector('.confirmation-overlay');
      if (overlay) {
        overlay.classList.add('confirmation-dialog');
      }
      
      // Add to DOM
      document.body.appendChild(confirmationDialog);
      this.setupConfirmationDialogHandlers(resolve);
    });
  }

  /**
   * Show in-place clear confirmation
   * @param {HTMLElement} clearButton - The clear button element
   * @param {Function} onConfirm - Callback for when clear is confirmed
   */
  showClearConfirmation(clearButton, onConfirm) {
    if (!clearButton) return;

    // Create confirmation UI
    const confirmationHTML = `
      <div class="clear-confirmation">
        <span>Clear all?</span>
        <button class="confirm-clear-btn">Yes</button>
        <button class="cancel-clear-btn">No</button>
      </div>
    `;

    // Store original HTML for restoration
    const originalHTML = clearButton.outerHTML;
    clearButton.outerHTML = confirmationHTML;

    // Set up event handlers
    this.setupClearConfirmationHandlers(originalHTML, onConfirm);
  }

  /**
   * Track a pending save request
   * @param {string} requestId - Unique request identifier
   * @param {Object} requestInfo - Request information (closeCallback, errorElement, saveButton)
   */
  trackSaveRequest(requestId, requestInfo) {
    this.pendingSaveRequests.set(requestId, requestInfo);
  }



  // Private helper methods

  removeExistingDialog(selector) {
    const existingDialog = document.querySelector(selector);
    if (existingDialog) {
      existingDialog.remove();
    }
  }

  setupErrorDialogHandlers() {
    const addedOverlay = document.querySelector('.confirmation-overlay.error-dialog');
    const okButton = addedOverlay?.querySelector('.error-dialog-ok');
    
    const closeDialog = () => {
      if (addedOverlay) {
        addedOverlay.classList.remove('visible');
        setTimeout(() => addedOverlay.remove(), 300);
      }
    };
    
    // Set up event handlers
    if (okButton) {
      okButton.addEventListener('click', closeDialog);
    }
    
    // Set up overlay click handler
    if (addedOverlay) {
      addedOverlay.addEventListener('click', (e) => {
        if (e.target === addedOverlay) {
          closeDialog();
        }
      });
    }
    
    // Show the dialog with animation
    setTimeout(() => {
      if (addedOverlay) {
        addedOverlay.classList.add('visible');
      }
    }, 10);
  }

  setupConfirmationDialogHandlers(resolve) {
    const addedOverlay = document.querySelector('.confirmation-overlay.confirmation-dialog');
    const confirmButton = addedOverlay?.querySelector('.confirmation-dialog-confirm');
    const cancelButton = addedOverlay?.querySelector('.confirmation-dialog-cancel');
    
    const closeDialog = (result) => {
      if (addedOverlay) {
        addedOverlay.classList.remove('visible');
        setTimeout(() => {
          addedOverlay.remove();
          resolve(result);
        }, 300);
      } else {
        resolve(result);
      }
    };
    
    // Set up event handlers
    if (confirmButton) {
      confirmButton.addEventListener('click', () => closeDialog(true));
    }
    
    if (cancelButton) {
      cancelButton.addEventListener('click', () => closeDialog(false));
    }
    
    // Set up overlay click handler (acts as cancel)
    if (addedOverlay) {
      addedOverlay.addEventListener('click', (e) => {
        if (e.target === addedOverlay) {
          closeDialog(false);
        }
      });
    }
    
    // Show the dialog with animation
    setTimeout(() => {
      if (addedOverlay) {
        addedOverlay.classList.add('visible');
      }
    }, 10);
  }

  setupClearConfirmationHandlers(originalHTML, onConfirm) {
    const confirmBtn = document.querySelector(".confirm-clear-btn");
    const cancelBtn = document.querySelector(".cancel-clear-btn");

    const restoreButton = () => {
      const confirmation = document.querySelector(".clear-confirmation");
      if (confirmation && originalHTML) {
        confirmation.outerHTML = originalHTML;
      }
    };

    confirmBtn?.addEventListener("click", () => {
      onConfirm();
      restoreButton();
    });

    cancelBtn?.addEventListener("click", restoreButton);

    // Auto-cancel after 3 seconds
    setTimeout(() => {
      if (document.querySelector(".clear-confirmation")) {
        restoreButton();
      }
    }, 3000);
  }
} 