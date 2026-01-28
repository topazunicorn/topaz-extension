/**
 * Facade for ContentFingerprint operations
 * Simplifies fingerprint interactions and provides a cleaner API
 * @class
 */
// eslint-disable-next-line no-unused-vars
class FingerprintManager {
  /**
   * Create a FingerprintManager instance
   * @param {ContentFingerprint} contentFingerprint - ContentFingerprint instance
   */
  constructor(contentFingerprint) {
    this.contentFingerprint = contentFingerprint;
  }

  /**
   * Check if element should be auto-deleted based on fingerprint similarity
   * @param {HTMLElement} element - Element to check
   * @returns {AutoDeleteResult} Result with shouldDelete flag and details
   */
  shouldAutoDelete(element) {
    return this.contentFingerprint.checkForAutoDelete(element);
  }

  /**
   * Store fingerprints for multiple elements
   * @param {HTMLElement[]} elements - Elements to store fingerprints for
   * @returns {StorageResult} Storage result with statistics
   */
  storeFingerprintsForGrid(elements) {
    if (!elements || elements.length === 0) {
      return { processed: 0, stored: 0, duplicates: 0 };
    }
    return this.contentFingerprint.storeFingerprints(elements);
  }

  /**
   * Mark fingerprints as deleted for given elements
   * @param {{element: HTMLElement}[]} elements - Elements to mark as deleted
   * @returns {Object[]} Array of deletion results
   */
  markAsDeleted(elements) {
    if (!elements || elements.length === 0) {
      return [];
    }
    return this.contentFingerprint.markFingerprintsAsDeleted(elements);
  }

  /**
   * Check if a fingerprint exists for an element
   * @param {HTMLElement} element - Element to check
   * @returns {boolean} True if fingerprint exists
   */
  exists(element) {
    return this.contentFingerprint.checkFingerprintExists(element);
  }

  /**
   * Clear all stored fingerprints
   */
  clear() {
    this.contentFingerprint.clear();
  }

  /**
   * Get count of stored fingerprints
   * @returns {number} Number of stored fingerprints
   */
  count() {
    return this.contentFingerprint.fingerprints ? this.contentFingerprint.fingerprints.size : 0;
  }

  /**
   * Check if element should be auto-deleted and doesn't already have a fingerprint
   * @param {HTMLElement} element - Element to check
   * @returns {FingerprintCheckResult} Result with shouldProcess flag and autoDeleteResult
   */
  checkNewElement(element) {
    const autoDeleteResult = this.shouldAutoDelete(element);
    const hasFingerprint = this.exists(element);

    return {
      shouldProcess: !hasFingerprint,
      autoDeleteResult,
      hasFingerprint,
    };
  }
}
