/**
 * GridAnalysisQueue - Manages per-grid queuing to prevent race conditions during fast scrolling
 */
class GridAnalysisQueue {
  constructor(eventBus) {
    this.eventBus = eventBus;
    
    // Map of gridId -> queue array
    this.gridQueues = new Map();
    
    // Set of gridIds currently being processed
    this.processingGrids = new Set();
    
    // Configuration
    this.maxQueueSize = 10;
    this.queueProcessingTimeout = null;
    
    // Bind methods
    this.processNextInQueue = this.processNextInQueue.bind(this);
    this.handleAnalysisComplete = this.handleAnalysisComplete.bind(this);
    
    // Listen for analysis completion events
    this.eventBus.on(EVENTS.ANALYSIS_COMPLETE, this.handleAnalysisComplete);
  }

  /**
   * Enqueue grid structure for analysis
   * @param {Object} gridStructure - Grid structure data to analyze
   * @returns {boolean} True if enqueued, false if queue is full
   */
  enqueueAnalysis(gridStructure) {
    if (!gridStructure || !gridStructure.grids || gridStructure.grids.length === 0) {
      return false;
    }

    let enqueued = false;

    // Group analysis items by grid ID
    for (const gridData of gridStructure.grids) {
      const gridId = gridData.id;
      
      if (!this.gridQueues.has(gridId)) {
        this.gridQueues.set(gridId, []);
      }
      
      const queue = this.gridQueues.get(gridId);
      
      // Check queue size limit
      if (queue.length >= this.maxQueueSize) {
        console.warn(`🚨 QUEUE: Grid ${gridId} queue is full (${this.maxQueueSize} items), dropping oldest`);
        queue.shift(); // Remove oldest item
      }
      
      // Add to queue
      const queueItem = {
        gridId: gridId,
        gridData: gridData,
        timestamp: Date.now(),
        gridStructure: {
          timestamp: gridStructure.timestamp,
          totalGrids: 1,
          grids: [gridData]
        }
      };
      
      queue.push(queueItem);
      enqueued = true;
      
      console.log(`📋 QUEUE: Grid ${gridId} - Added to queue (${queue.length} items)`);
    }

    // Start processing if enqueued anything
    if (enqueued) {
      this.scheduleQueueProcessing();
    }
    
    return enqueued;
  }

  /**
   * Schedule queue processing (debounced to avoid excessive processing)
   */
  scheduleQueueProcessing() {
    if (this.queueProcessingTimeout) {
      clearTimeout(this.queueProcessingTimeout);
    }
    
    this.queueProcessingTimeout = setTimeout(() => {
      this.processAllQueues();
      this.queueProcessingTimeout = null;
    }, 50); // Short delay to batch multiple enqueue calls
  }

  /**
   * Process all grid queues
   */
  processAllQueues() {
    for (const [gridId, queue] of this.gridQueues.entries()) {
      if (queue.length > 0 && !this.processingGrids.has(gridId)) {
        this.processNextInQueue(gridId);
      }
    }
  }

  /**
   * Process next item in queue for a specific grid
   * @param {string} gridId - Grid ID to process
   */
  processNextInQueue(gridId) {
    const queue = this.gridQueues.get(gridId);
    
    if (!queue || queue.length === 0) {
      return;
    }
    
    if (this.processingGrids.has(gridId)) {
      console.log(`⏳ QUEUE: Grid ${gridId} is already being processed, waiting...`);
      return;
    }
    
    // Get next item from queue
    const queueItem = queue.shift();
    
    if (!queueItem) {
      return;
    }
    
    // Mark grid as being processed
    this.processingGrids.add(gridId);
    
    console.log(`🚀 QUEUE: Processing grid ${gridId} (${queue.length} items remaining in queue)`);
    
    // Emit analysis request event
    this.eventBus.emit(EVENTS.ANALYSIS_REQUESTED, {
      gridStructure: queueItem.gridStructure,
      queueItem: queueItem
    });
  }

  /**
   * Handle analysis completion
   * @param {Object} data - Analysis completion data
   */
  handleAnalysisComplete(data) {
    const gridId = data.gridId;
    
    if (!gridId) {
      console.warn('⚠️ QUEUE: Analysis complete event missing gridId');
      return;
    }
    
    // Mark grid as no longer being processed
    this.processingGrids.delete(gridId);
    
    console.log(`✅ QUEUE: Grid ${gridId} analysis complete`);
    
    // Process next item in queue for this grid
    const queue = this.gridQueues.get(gridId);
    if (queue && queue.length > 0) {
      console.log(`🔄 QUEUE: Grid ${gridId} has ${queue.length} items remaining, processing next...`);
      // Schedule next processing
      setTimeout(() => {
        this.processNextInQueue(gridId);
      }, 100); // Small delay to prevent rapid-fire processing
    }
  }

  /**
   * Check if any grid is currently being processed
   * @returns {boolean} True if any grid is being processed
   */
  isProcessing() {
    return this.processingGrids.size > 0;
  }

  /**
   * Check if a specific grid is being processed
   * @param {string} gridId - Grid ID to check
   * @returns {boolean} True if grid is being processed
   */
  isGridProcessing(gridId) {
    return this.processingGrids.has(gridId);
  }

  /**
   * Get queue status for debugging
   * @returns {Object} Queue status information
   */
  getQueueStatus() {
    const status = {
      totalQueues: this.gridQueues.size,
      processingCount: this.processingGrids.size,
      queues: {}
    };
    
    for (const [gridId, queue] of this.gridQueues.entries()) {
      status.queues[gridId] = {
        queueLength: queue.length,
        isProcessing: this.processingGrids.has(gridId),
        oldestTimestamp: queue.length > 0 ? queue[0].timestamp : null,
        newestTimestamp: queue.length > 0 ? queue[queue.length - 1].timestamp : null
      };
    }
    
    return status;
  }

  /**
   * Clear queue for a specific grid
   * @param {string} gridId - Grid ID to clear
   */
  clearGridQueue(gridId) {
    const queue = this.gridQueues.get(gridId);
    if (queue) {
      const clearedCount = queue.length;
      queue.length = 0;
      this.processingGrids.delete(gridId);
      console.log(`🧹 QUEUE: Cleared ${clearedCount} items from grid ${gridId} queue`);
    }
  }

  /**
   * Clear all queues
   */
  clearAllQueues() {
    let totalCleared = 0;
    
    for (const [gridId, queue] of this.gridQueues.entries()) {
      totalCleared += queue.length;
      queue.length = 0;
    }
    
    this.processingGrids.clear();
    this.gridQueues.clear();
    
    if (this.queueProcessingTimeout) {
      clearTimeout(this.queueProcessingTimeout);
      this.queueProcessingTimeout = null;
    }
    
    console.log(`🧹 QUEUE: Cleared all queues (${totalCleared} total items)`);
  }

  /**
   * Destroy the queue manager
   */
  destroy() {
    this.clearAllQueues();
    
    // Remove event listeners
    this.eventBus.off(EVENTS.ANALYSIS_COMPLETE, this.handleAnalysisComplete);
    
    this.eventBus = null;
  }
}