import { StateAccessor } from './StateAccessor.js';
import { POPUP_EVENTS } from '../../../../shared/constants.js';

/**
 * Base Component class that all UI components extend
 */
export class Component {
  constructor(eventBus) {
    this.eventBus = eventBus;
    this.state = new StateAccessor(eventBus);
    this.element = null;
    this.initialized = false;
    this.listeners = new Map();
    this.children = new Map();
  }
  
  /**
   * Initialize the component
   */
  async initialize() {
    if (this.initialized) return;
    
    // Create DOM element
    this.element = this.createElement();
    
    // Cache DOM references
    this.cacheElements();
    
    // Set up event listeners
    this.setupEventListeners();
    
    // Setup state change listener
    this.eventBus.on(POPUP_EVENTS.UI_STATE_CHANGED, (data) => {
      this.onStateChange(data);
    });
    
    // Initial render
    await this.render();
    
    this.initialized = true;
  }
  
  /**
   * Create the component's DOM element
   * Override in subclasses
   */
  createElement() {
    throw new Error('createElement must be implemented by subclass');
  }
  
  /**
   * Cache DOM element references
   * Override in subclasses to cache specific elements
   */
  cacheElements() {
    // Override in subclasses
  }
  
  /**
   * Set up event listeners
   * Override in subclasses to add specific listeners
   */
  setupEventListeners() {
    // Override in subclasses
  }
  
  /**
   * Render the component
   * Override in subclasses
   */
  render() {
    // Override in subclasses
  }
  
  /**
   * Handle state changes
   * Called when UI state changes
   */
  onStateChange(data) {
    const { newState, oldState, timestamp } = data;
    // Override in subclasses to handle state changes
  }
  
  /**
   * Add DOM event listener with automatic cleanup
   */
  addDOMListener(element, event, handler, options) {
    if (!element) return;
    
    const listener = { element, event, handler, options };
    const key = `${event}_${Date.now()}_${Math.random()}`;
    
    this.listeners.set(key, listener);
    element.addEventListener(event, handler, options);
    
    return key;
  }
  
  /**
   * Remove DOM event listener
   */
  removeDOMListener(key) {
    const listener = this.listeners.get(key);
    if (listener) {
      const { element, event, handler, options } = listener;
      element.removeEventListener(event, handler, options);
      this.listeners.delete(key);
    }
  }
  
  /**
   * Add child component
   */
  addChild(name, component) {
    this.children.set(name, component);
  }
  
  /**
   * Get child component
   */
  getChild(name) {
    return this.children.get(name);
  }
  
  /**
   * Remove child component
   */
  removeChild(name) {
    const child = this.children.get(name);
    if (child) {
      if (child.destroy) {
        child.destroy();
      }
      this.children.delete(name);
    }
  }
  
  /**
   * Show the component
   */
  show() {
    console.log('[main debugging] Component show() called for:', this.constructor.name, 'element:', this.element);
    console.log('[edit trace] Component.show() called for:', this.constructor.name);
    if (this.element) {
      console.log('[edit trace] Element exists, setting display and removing hidden class');
      this.element.style.display = '';
      this.element.classList.remove('hidden');
      console.log('[main debugging] Component shown, display style:', this.element.style.display, 'classes:', this.element.classList.toString());
      console.log('[edit trace] Component shown, final display:', this.element.style.display, 'final classes:', this.element.classList.toString());
    } else {
      console.log('[main debugging] Component show() called but no element found');
      console.log('[edit trace] Component.show() called but no element found for:', this.constructor.name);
    }
  }
  
  /**
   * Hide the component
   */
  hide() {
    console.log('[main debugging] Component hide() called for:', this.constructor.name, 'element:', this.element);
    if (this.element) {
      this.element.style.display = 'none';
      this.element.classList.add('hidden');
      console.log('[main debugging] Component hidden, display style:', this.element.style.display, 'classes:', this.element.classList.toString());
    } else {
      console.log('[main debugging] Component hide() called but no element found');
    }
  }
  
  /**
   * Enable the component
   */
  enable() {
    if (this.element) {
      this.element.classList.remove('disabled');
      const inputs = this.element.querySelectorAll('input, button, select, textarea');
      inputs.forEach(input => input.disabled = false);
    }
  }
  
  /**
   * Disable the component
   */
  disable() {
    if (this.element) {
      this.element.classList.add('disabled');
      const inputs = this.element.querySelectorAll('input, button, select, textarea');
      inputs.forEach(input => input.disabled = true);
    }
  }
  
  /**
   * Query selector within component
   */
  $(selector) {
    return this.element ? this.element.querySelector(selector) : null;
  }
  
  /**
   * Query selector all within component
   */
  $$(selector) {
    return this.element ? Array.from(this.element.querySelectorAll(selector)) : [];
  }
  
  /**
   * Emit event through EventBus
   */
  emit(event, data) {
    this.eventBus.emit(event, data);
  }
  
  /**
   * Get template from DOM
   */
  getTemplate(templateId) {
    const template = document.getElementById(templateId);
    if (!template) {
      console.error(`Template ${templateId} not found`);
      return null;
    }
    return template.content.cloneNode(true);
  }
  
  /**
   * Clean up and destroy the component
   */
  destroy() {
    // Remove all DOM listeners
    for (const [key, listener] of this.listeners) {
      this.removeDOMListener(key);
    }
    
    // Destroy all children
    for (const [name, child] of this.children) {
      if (child.destroy) {
        child.destroy();
      }
    }
    this.children.clear();
    
    // Remove element from DOM
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    
    // Cleanup state accessor
    if (this.state) {
      this.state.cleanup();
    }
    
    this.element = null;
    this.initialized = false;
  }
  
  /**
   * Update component based on data
   */
  update(data) {
    // Override in subclasses
  }
  
  /**
   * Get state value using event-driven StateAccessor
   */
  async getState(key) {
    return await this.state.get(key);
  }
  
  /**
   * Set state value using event-driven StateAccessor
   */
  async setState(updates) {
    return await this.state.set(updates);
  }
  
  /**
   * Merge state value using event-driven StateAccessor
   */
  async mergeState(updates) {
    return await this.state.merge(updates);
  }
} 