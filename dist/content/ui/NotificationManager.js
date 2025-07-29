/**
 * Manages the "X items blocked" toast notification.
 */
class NotificationManager {
    constructor() {
        this.notificationElement = null;
        this.blockedCount = 0;
        this.hideTimeout = null;
    }
    incrementBlockedCount(count) {
        this.blockedCount += count;
        this.show();
    }
    show() {
        // If a hide timer is scheduled, cancel it.
        if (this.hideTimeout) {
            clearTimeout(this.hideTimeout);
        }
        if (!this.notificationElement) {
            this.notificationElement = document.createElement('div');
            this.notificationElement.className = 'topaz-notification';
            document.body.appendChild(this.notificationElement);
            // Trigger fade-in animation.
            setTimeout(() => this.notificationElement?.classList.add('topaz-notification-visible'), 10);
        }
        this.notificationElement.textContent = `${this.blockedCount} ${this.blockedCount > 1 ? 'items' : 'item'} blocked`;
        // Schedule the notification to hide after a few seconds.
        this.hideTimeout = window.setTimeout(() => this.hide(), 4000);
    }
    hide() {
        if (this.notificationElement) {
            this.notificationElement.classList.remove('topaz-notification-visible');
            // Remove the element from the DOM after the transition ends.
            setTimeout(() => {
                this.notificationElement?.remove();
                this.notificationElement = null;
                this.blockedCount = 0; // Reset count for the next batch.
            }, 300);
        }
    }
    showError(message) {
        this.blockedCount = 0; // Don't mix counts with errors
        this.show();
        if (this.notificationElement) {
            this.notificationElement.textContent = `Error: ${message}`;
            this.notificationElement.style.backgroundColor = '#d32f2f';
        }
    }
}
export default NotificationManager;
