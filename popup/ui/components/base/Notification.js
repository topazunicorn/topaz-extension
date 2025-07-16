import { Component } from './Component.js';

/**
 * Reusable Notification component for temporary messages
 */
export class Notification extends Component {
  constructor(eventBus) {
    super(eventBus);
    this.activeNotifications = new Map();
    this.notificationContainer = null;
  }
  
  createElement() {
    // Notification creates elements dynamically, return null for base element
    return null;
  }
  
  /**
   * Initialize the notification container
   */
  initialize() {
    if (this.initialized) return;
    
    // Create notification container
    this.notificationContainer = document.createElement('div');
    this.notificationContainer.className = 'notification-container';
    document.body.appendChild(this.notificationContainer);
    
    this.initialized = true;
  }
  
  /**
   * Show a notification
   */
  show(config) {
    const {
      id = this.generateId(),
      type = 'info', // 'success', 'error', 'warning', 'info'
      title = '',
      message = '',
      duration = 5000, // auto-hide after duration (0 = manual close only)
      position = 'top-right', // 'top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'
      closeable = true,
      onClick = null,
      onClose = null,
      className = '',
      icon = null
    } = config;
    
    // Initialize if needed
    if (!this.initialized) {
      this.initialize();
    }
    
    // Create notification element
    const notificationElement = this.createNotificationElement({
      id, type, title, message, closeable, className, icon
    });
    
    // Store notification info
    const notificationInfo = {
      id,
      element: notificationElement,
      config,
      timeoutId: null,
      onClose
    };
    
    this.activeNotifications.set(id, notificationInfo);
    
    // Set position
    this.notificationContainer.className = `notification-container ${position}`;
    
    // Add to container
    this.notificationContainer.appendChild(notificationElement);
    
    // Set up event handlers
    this.setupNotificationEventHandlers(notificationInfo, onClick);
    
    // Show with animation
    requestAnimationFrame(() => {
      notificationElement.classList.add('visible');
    });
    
    // Auto-hide if duration is set
    if (duration > 0) {
      notificationInfo.timeoutId = setTimeout(() => {
        this.hide(id);
      }, duration);
    }
    
    return id;
  }
  
  /**
   * Hide a notification
   */
  hide(notificationId) {
    const notificationInfo = this.activeNotifications.get(notificationId);
    if (!notificationInfo) return;
    
    const { element, timeoutId, onClose } = notificationInfo;
    
    // Clear timeout if exists
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    
    // Hide with animation
    element.classList.remove('visible');
    element.classList.add('hiding');
    
    // Remove after animation
    setTimeout(() => {
      if (element.parentNode) {
        element.parentNode.removeChild(element);
      }
      
      // Clean up
      this.activeNotifications.delete(notificationId);
      
      // Call onClose callback
      if (onClose) {
        onClose();
      }
    }, 300);
  }
  
  /**
   * Hide all notifications
   */
  hideAll() {
    const notificationIds = Array.from(this.activeNotifications.keys());
    notificationIds.forEach(id => this.hide(id));
  }
  
  /**
   * Create notification DOM element
   */
  createNotificationElement(options) {
    const { id, type, title, message, closeable, className, icon } = options;
    
    const notification = document.createElement('div');
    notification.className = `notification ${type}-notification ${className}`;
    notification.dataset.notificationId = id;
    
    // Add icon
    if (icon || this.getDefaultIcon(type)) {
      const iconElement = document.createElement('div');
      iconElement.className = 'notification-icon';
      iconElement.innerHTML = icon || this.getDefaultIcon(type);
      notification.appendChild(iconElement);
    }
    
    // Add content
    const content = document.createElement('div');
    content.className = 'notification-content';
    
    if (title) {
      const titleElement = document.createElement('div');
      titleElement.className = 'notification-title';
      titleElement.textContent = title;
      content.appendChild(titleElement);
    }
    
    if (message) {
      const messageElement = document.createElement('div');
      messageElement.className = 'notification-message';
      messageElement.textContent = message;
      content.appendChild(messageElement);
    }
    
    notification.appendChild(content);
    
    // Add close button
    if (closeable) {
      const closeButton = document.createElement('button');
      closeButton.className = 'notification-close';
      closeButton.innerHTML = '×';
      closeButton.onclick = (e) => {
        e.stopPropagation();
        this.hide(id);
      };
      notification.appendChild(closeButton);
    }
    
    return notification;
  }
  
  /**
   * Get default icon for notification type
   */
  getDefaultIcon(type) {
    const icons = {
      success: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg>',
      error: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>',
      warning: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
      info: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
    };
    return icons[type] || '';
  }
  
  /**
   * Set up event handlers for notification
   */
  setupNotificationEventHandlers(notificationInfo, onClick) {
    const { id, element } = notificationInfo;
    
    // Click handler
    if (onClick) {
      element.addEventListener('click', (e) => {
        // Don't trigger if clicking close button
        if (!e.target.classList.contains('notification-close')) {
          onClick(id);
        }
      });
      element.style.cursor = 'pointer';
    }
  }
  
  /**
   * Generate unique notification ID
   */
  generateId() {
    return `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Show success notification
   */
  showSuccess(message, title = '', duration = 3000) {
    return this.show({
      type: 'success',
      title,
      message,
      duration
    });
  }
  
  /**
   * Show error notification
   */
  showError(message, title = '', duration = 5000) {
    return this.show({
      type: 'error',
      title,
      message,
      duration
    });
  }
  
  /**
   * Show warning notification
   */
  showWarning(message, title = '', duration = 4000) {
    return this.show({
      type: 'warning',
      title,
      message,
      duration
    });
  }
  
  /**
   * Show info notification
   */
  showInfo(message, title = '', duration = 3000) {
    return this.show({
      type: 'info',
      title,
      message,
      duration
    });
  }
  
  /**
   * Update notification content
   */
  updateNotification(notificationId, updates) {
    const notificationInfo = this.activeNotifications.get(notificationId);
    if (!notificationInfo) return;
    
    const { element } = notificationInfo;
    
    if (updates.title) {
      const titleElement = element.querySelector('.notification-title');
      if (titleElement) {
        titleElement.textContent = updates.title;
      }
    }
    
    if (updates.message) {
      const messageElement = element.querySelector('.notification-message');
      if (messageElement) {
        messageElement.textContent = updates.message;
      }
    }
    
    if (updates.type) {
      // Update notification type class
      element.className = element.className.replace(/\b\w+-notification\b/g, '');
      element.classList.add(`${updates.type}-notification`);
      
      // Update icon
      const iconElement = element.querySelector('.notification-icon');
      if (iconElement) {
        iconElement.innerHTML = this.getDefaultIcon(updates.type);
      }
    }
  }
  
  /**
   * Get active notification count
   */
  getNotificationCount() {
    return this.activeNotifications.size;
  }
  
  /**
   * Destroy component
   */
  destroy() {
    this.hideAll();
    if (this.notificationContainer && this.notificationContainer.parentNode) {
      this.notificationContainer.parentNode.removeChild(this.notificationContainer);
    }
    super.destroy();
  }
} 