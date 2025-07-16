/**
 * Component utility functions and base functionality
 */

export const ComponentBase = {
  /**
   * Helper to create a component element from HTML string
   */
  createElement(html) {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  },
  
  /**
   * Helper to batch DOM updates
   */
  batchUpdate(updates) {
    requestAnimationFrame(() => {
      updates.forEach(update => update());
    });
  },
  
  /**
   * Helper to debounce function calls
   */
  debounce(fn, delay = 250) {
    let timeoutId;
    return (...args) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => fn(...args), delay);
    };
  },
  
  /**
   * Helper to throttle function calls
   */
  throttle(fn, limit = 250) {
    let inThrottle;
    let lastTime;
    return (...args) => {
      if (!inThrottle) {
        fn(...args);
        lastTime = Date.now();
        inThrottle = true;
      } else {
        const timeSinceLastCall = Date.now() - lastTime;
        if (timeSinceLastCall >= limit) {
          fn(...args);
          lastTime = Date.now();
        }
      }
    };
  },
  
  /**
   * Helper to observe element visibility
   */
  observeVisibility(element, callback, options = {}) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        callback(entry.isIntersecting);
      });
    }, options);
    
    observer.observe(element);
    
    return () => observer.disconnect();
  },
  
  /**
   * Helper to animate value changes
   */
  animateValue(element, start, end, duration = 300) {
    const startTime = performance.now();
    
    const update = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      const currentValue = start + (end - start) * progress;
      element.textContent = Math.round(currentValue);
      
      if (progress < 1) {
        requestAnimationFrame(update);
      }
    };
    
    requestAnimationFrame(update);
  }
}; 