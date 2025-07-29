/**
 * Uses a MutationObserver to efficiently watch for changes to the DOM.
 */
class DOMObserver {
    constructor(callback) {
        this.observer = null;
        this.callback = callback;
    }
    start() {
        if (this.observer)
            return; // Already observing.
        this.observer = new MutationObserver(this.callback);
        this.observer.observe(document.body, {
            childList: true,
            subtree: true,
        });
    }
    stop() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
    }
}
export default DOMObserver;
