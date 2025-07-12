import EventBus from './EventBus.js';
import StateManager from '../managers/StateManager.js';
import TabManager from '../managers/TabManager.js';
import StatsManager from '../managers/StatsManager.js';
import MessageRouter from '../managers/MessageRouter.js';
import ContentHandler from '../handlers/ContentHandler.js';
// COMMENTED OUT: Auth functionality disabled
// import AuthHandler from '../handlers/AuthHandler.js';
import AnalysisHandler from '../handlers/AnalysisHandler.js';
import { EVENTS } from '../utils/constants.js';
import { createLogger } from '../utils/logger.js';
import API from '../api.js';

class BackgroundController {
  constructor() {
    this.logger = createLogger('BackgroundController');
    this.eventBus = new EventBus();
    this.api = new API();
    this.stateManager = new StateManager(this.eventBus);
    this.statsManager = new StatsManager(this.eventBus);
    this.tabManager = new TabManager(
      this.eventBus,
      this.stateManager
    );
    this.messageRouter = new MessageRouter(this.eventBus);
    
    this.contentHandler = new ContentHandler(
      this.eventBus,
      this.stateManager,
      this.tabManager,
      this.statsManager
    );
    // COMMENTED OUT: Auth functionality disabled
    // this.authHandler = new AuthHandler(
    //   this.eventBus,
    //   this.stateManager,
    //   this.api
    // );
    this.analysisHandler = new AnalysisHandler(
      this.eventBus,
      this.tabManager,
      this.api
    );
    this.setupEventListeners();
    this.registerMessageHandlers();
  }


  async initialize() {
    try {
      this.logger.info('Initializing BackgroundController');
      
      await this.stateManager.initialize();
      
      // COMMENTED OUT: Auth functionality disabled
      // await this.api.init();
      
      await this.debugStorageState();
      
      this.logger.info('BackgroundController initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize BackgroundController', error);
    }
  }

  /**
   * Setup internal event listeners
   */
  setupEventListeners() {
    this.eventBus.on(EVENTS.EXTENSION_ENABLED, async () => {
      const tabs = await this.tabManager.getAllTabs();
      for (const tab of tabs) {
        if (tab.url && this.stateManager.isAllowedWebsite(tab.url)) {
          await this.tabManager.enableTab(tab.id, tab.url);
        }
      }
    });
    
    this.eventBus.on(EVENTS.EXTENSION_DISABLED, async () => {
      await this.tabManager.sendMessageToAllTabs({ type: 'DISABLE' });
    });
  
    // COMMENTED OUT: Auth functionality disabled
    // this.eventBus.on(EVENTS.AUTH_STATE_CHANGED, (data) => {
    //   this.logger.info('Auth state changed', data);
    // });

    this.eventBus.on(EVENTS.STATS_UPDATED, (data) => {
      this.logger.debug('Stats updated', data);
    });

    this.eventBus.on(EVENTS.TAB_READY, (data) => {
      this.logger.debug('Tab ready', data);
    });

    this.eventBus.on(EVENTS.GRID_ANALYSIS_COMPLETE, (data) => {
      if (data.success) {
        this.logger.info('Grid analysis completed successfully', {
          tabId: data.tabId,
          instructionCount: data.instructionCount
        });
      } else {
        this.logger.warn('Grid analysis failed', {
          tabId: data.tabId,
          error: data.error
        });
      }
    });
  }

  /**
   * Register all message handlers
   */
  registerMessageHandlers() {
    const handlers = {
      ...this.contentHandler.getHandlers(),
      // COMMENTED OUT: Auth functionality disabled
      // ...this.authHandler.getHandlers(),
      ...this.analysisHandler.getHandlers()
    };

    this.messageRouter.registerDefaultHandlers(handlers);
    
    this.logger.info('Message handlers registered', {
      count: Object.keys(handlers).length,
      types: Object.keys(handlers)
    });
  }

  /**
   * Debug storage state
   */
  async debugStorageState() {
    try {
      const allData = await chrome.storage.local.get();
      const bytesInUse = await chrome.storage.local.getBytesInUse();
      this.logger.debug('Storage state', {
        bytesInUse,
        keys: Object.keys(allData).length,
        extensionEnabled: allData.extensionEnabled,
        isAuthenticated: allData.isAuthenticated
      });

      const testKey = 'topaz_storage_test';
      const testValue = { test: true, timestamp: Date.now() };
      
      await chrome.storage.local.set({ [testKey]: testValue });
      const testResult = await chrome.storage.local.get([testKey]);
      
      if (JSON.stringify(testResult[testKey]) === JSON.stringify(testValue)) {
        await chrome.storage.local.remove([testKey]);
        this.logger.debug('Storage test passed');
      } else {
        this.logger.warn('Storage test failed');
      }
    } catch (error) {
      this.logger.error('Failed to debug storage state', error);
    }
  }

  /**
   * Get current system state
   */
  getSystemState() {
    return {
      state: this.stateManager.getState(),
      registeredHandlers: this.messageRouter.getRegisteredTypes(),
      events: this.eventBus.getEvents()
    };
  }

  /**
   * Enable debug mode
   */
  enableDebugMode() {
    this.eventBus.setDebug(true);
    this.logger.setLogLevel('debug');
    this.logger.info('Debug mode enabled');
  }

  /**
   * Disable debug mode
   */
  disableDebugMode() {
    this.eventBus.setDebug(false);
    this.logger.setLogLevel('info');
    this.logger.info('Debug mode disabled');
  }
}

export default BackgroundController; 