import { Component } from './base/Component.js';
// import { NumberUtils } from '../../utils/NumberUtils.js'; // DISABLED for now

/**
 * StatsDisplay component shows blocked content statistics - DISABLED
 */
export class StatsDisplay extends Component {
  constructor(eventBus) {
    super(eventBus);
    this.stats = {
      blockedToday: 0,
      totalBlocked: 0
    };
  }
  
  createElement() {
    return document.querySelector('.stats-section');
  }
  
  cacheElements() {
    this.elements = {
      blockedCount: this.$('#blockedCount'),
      totalBlocked: this.$('#totalBlocked')
    };
  }
  
  render() {
    // this.updateDisplay(); // DISABLED for now
  }
  
  updateStats(stats) {
    // this.stats = {
    //   blockedToday: stats.blockedToday || 0,
    //   totalBlocked: stats.totalBlocked || 0
    // };
    // this.updateDisplay(); // DISABLED for now
  }
  
  updateDisplay() {
    // if (this.elements.blockedCount) {
    //   const formattedToday = NumberUtils.formatBlockedCount(this.stats.blockedToday);
    //   this.animateNumber(this.elements.blockedCount, formattedToday);
    // }
    // 
    // if (this.elements.totalBlocked) {
    //   const formattedTotal = NumberUtils.formatBlockedCount(this.stats.totalBlocked);
    //   this.animateNumber(this.elements.totalBlocked, formattedTotal);
    // }
  }
  
  animateNumber(element, newValue) {
    const currentValue = element.textContent;
    
    if (currentValue !== newValue) {
      // Add animation class
      element.classList.add('updating');
      
      // Update value
      element.textContent = newValue;
      
      // Remove animation class after animation completes
      setTimeout(() => {
        element.classList.remove('updating');
      }, 300);
    }
  }
  
  incrementBlockedToday() {
    this.stats.blockedToday++;
    this.updateDisplay();
  }
  
  resetDailyCount() {
    this.stats.blockedToday = 0;
    this.updateDisplay();
  }
} 