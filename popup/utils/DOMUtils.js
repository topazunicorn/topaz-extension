export class DOMUtils {
  static escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  static createConfirmationOverlay(id, title, message, confirmText, cancelText = "Cancel") {
    const overlay = document.createElement('div');
    overlay.id = id;
    overlay.className = 'confirmation-overlay';
    overlay.innerHTML = `
      <div class="confirmation-popup">
        <div class="confirmation-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
        </div>
        <h3 class="confirmation-title">${this.escapeHtml(title)}</h3>
        <p class="confirmation-message">${this.escapeHtml(message)}</p>
        <div class="confirmation-buttons">
          <button id="${id}Cancel" class="confirmation-button cancel">${cancelText}</button>
          <button id="${id}Confirm" class="confirmation-button confirm">${confirmText}</button>
        </div>
      </div>
    `;
    return overlay;
  }

  static showOverlay(overlayId) {
    const overlay = document.getElementById(overlayId);
    if (overlay) {
      overlay.classList.add('visible');
    }
  }

  static hideOverlay(overlayId) {
    const overlay = document.getElementById(overlayId);
    if (overlay) {
      overlay.classList.remove('visible');
    }
  }

  static removeOverlay(overlayId) {
    const overlay = document.getElementById(overlayId);
    if (overlay) {
      overlay.remove();
    }
  }

  static addOverlayClickListener(overlayId, callback) {
    const overlay = document.getElementById(overlayId);
    if (overlay) {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          callback();
        }
      });
    }
  }

  static createErrorDialogFromTemplate(title, message) {
    const template = document.getElementById('errorDialogTemplate');
    if (!template) {
      console.error('Error dialog template not found');
      return null;
    }
    
    const dialogElement = template.content.cloneNode(true);
    const overlay = dialogElement.querySelector('.confirmation-overlay');
    const titleElement = dialogElement.querySelector('.error-dialog-title');
    const messageElement = dialogElement.querySelector('.error-dialog-message');
    
    if (titleElement) titleElement.textContent = title;
    if (messageElement) messageElement.textContent = message;
    
    return dialogElement;
  }

  static createConfirmationDialogFromTemplate(title, message, confirmText = "OK", cancelText = "Cancel") {
    const template = document.getElementById('confirmationDialogTemplate');
    if (!template) {
      console.error('Confirmation dialog template not found');
      return null;
    }
    
    const dialogElement = template.content.cloneNode(true);
    const overlay = dialogElement.querySelector('.confirmation-overlay');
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
} 