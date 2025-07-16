export class ColorUtils {
  /**
   * Validate if a string is a valid hex color
   * @param {string} color - Color string to validate
   * @returns {boolean} - Whether the color is valid
   */
  static validateHexColor(color) {
    if (!color || typeof color !== 'string') return false;
    const hexRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/;
    return hexRegex.test(color);
  }

  /**
   * Lighten a hex color by a percentage
   * @param {string} color - Hex color
   * @param {number} percent - Percentage to lighten (0-100)
   * @returns {string} - Lightened hex color
   */
  static lightenColor(color, percent) {
    const num = parseInt(color.slice(1), 16);
    const amt = Math.round(2.55 * percent);
    const R = (num >> 16) + amt;
    const G = (num >> 8 & 0x00FF) + amt;
    const B = (num & 0x0000FF) + amt;
    return '#' + (0x1000000 + (R < 255 ? R < 1 ? 0 : R : 255) * 0x10000 +
      (G < 255 ? G < 1 ? 0 : G : 255) * 0x100 +
      (B < 255 ? B < 1 ? 0 : B : 255)).toString(16).slice(1);
  }

  /**
   * Convert hex color to RGB values
   * @param {string} color - Hex color
   * @returns {Object} - {r, g, b} RGB values
   */
  static hexToRgb(color) {
    const validColor = this.validateHexColor(color) ? color : '#ff9823';
    const r = parseInt(validColor.slice(1, 3), 16);
    const g = parseInt(validColor.slice(3, 5), 16);
    const b = parseInt(validColor.slice(5, 7), 16);
    return { r, g, b };
  }

  /**
   * Calculate brightness of a color (0-255)
   * @param {string} color - Hex color
   * @returns {number} - Brightness value
   */
  static calculateBrightness(color) {
    const { r, g, b } = this.hexToRgb(color);
    return (r * 299 + g * 587 + b * 114) / 1000;
  }

  /**
   * Get contrasting text color (black or white) for a background color
   * @param {string} backgroundColor - Hex background color
   * @returns {string} - '#1a1a1a' or '#ffffff'
   */
  static getContrastingTextColor(backgroundColor) {
    const brightness = this.calculateBrightness(backgroundColor);
    return brightness > 128 ? '#1a1a1a' : '#ffffff';
  }

  /**
   * Apply color styling to a profile chip
   * @param {HTMLElement} chip - The profile chip element
   * @param {string} color - The color hex value
   * @param {boolean} isActive - Whether the profile is active
   */
  static applyProfileChipColor(chip, color, isActive) {
    // Validate and normalize color input
    const validColor = this.validateHexColor(color) ? color : '#ff9823';
    const { r, g, b } = this.hexToRgb(validColor);
    
    if (isActive) {
      // Active state: solid background with contrasting text
      chip.style.backgroundColor = validColor;
      chip.style.borderColor = validColor;
      chip.style.color = this.getContrastingTextColor(validColor);
    } else {
      // Inactive state: transparent background with colored border
      chip.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.15)`;
      chip.style.borderColor = `rgba(${r}, ${g}, ${b}, 0.3)`;
      chip.style.color = validColor;
    }
    
    // Store original styles for hover effect
    chip.dataset.originalBg = chip.style.backgroundColor;
    chip.dataset.originalBorder = chip.style.borderColor;
    
    // Set up hover effects
    this.setupChipHoverEffects(chip, { r, g, b }, validColor, isActive);
  }

  /**
   * Set up hover effects for a profile chip
   * @param {HTMLElement} chip - The profile chip element
   * @param {Object} rgb - RGB color values {r, g, b}
   * @param {string} color - Hex color value
   * @param {boolean} isActive - Whether the profile is active
   */
  static setupChipHoverEffects(chip, rgb, color, isActive) {
    const { r, g, b } = rgb;
    
    // Remove existing listeners to avoid duplicates
    chip.removeEventListener('mouseenter', chip._hoverEnter);
    chip.removeEventListener('mouseleave', chip._hoverLeave);
    
    // Create new event handlers
    chip._hoverEnter = () => {
      if (!isActive) {
        chip.style.backgroundColor = `rgba(${r}, ${g}, ${b}, 0.25)`;
      } else {
        // Slightly lighten the color on hover for active chips
        const lighterColor = this.lightenColor(color, 10);
        chip.style.backgroundColor = lighterColor;
        chip.style.borderColor = lighterColor;
      }
    };
    
    chip._hoverLeave = () => {
      chip.style.backgroundColor = chip.dataset.originalBg;
      chip.style.borderColor = chip.dataset.originalBorder;
    };
    
    // Add event listeners
    chip.addEventListener('mouseenter', chip._hoverEnter);
    chip.addEventListener('mouseleave', chip._hoverLeave);
  }

  /**
   * Create RGBA string from RGB values and alpha
   * @param {number} r - Red value (0-255)
   * @param {number} g - Green value (0-255)
   * @param {number} b - Blue value (0-255)
   * @param {number} alpha - Alpha value (0-1)
   * @returns {string} - RGBA string
   */
  static createRgbaString(r, g, b, alpha) {
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Set CSS custom properties for a color theme
   * @param {string} color - Base hex color
   * @param {string} prefix - CSS variable prefix (e.g., '--edit-title')
   */
  static setCssColorTheme(color, prefix = '--theme') {
    const { r, g, b } = this.hexToRgb(color);
    
    document.documentElement.style.setProperty(`${prefix}-color`, color);
    document.documentElement.style.setProperty(`${prefix}-color-transparent`, `rgba(${r}, ${g}, ${b}, 0.1)`);
    document.documentElement.style.setProperty(`${prefix}-color-light`, `rgba(${r}, ${g}, ${b}, 0.15)`);
    document.documentElement.style.setProperty(`${prefix}-color-border`, `rgba(${r}, ${g}, ${b}, 0.3)`);
  }

  /**
   * Generate a random hex color
   * @returns {string} - Random hex color
   */
  static generateRandomColor() {
    const colors = [
      '#ff9823', '#e74c3c', '#3498db', '#2ecc71', '#9b59b6',
      '#f39c12', '#1abc9c', '#34495e', '#e67e22', '#8e44ad'
    ];
    console.log('🔍 [COLOR_UTILS] colors array before length access:', colors);
    return colors[Math.floor(Math.random() * colors.length)];
  }

  /**
   * Get color palette for profiles
   * @returns {Array<string>} - Array of hex colors
   */
  static getProfileColorPalette() {
    return [
      '#ff9823', // Default orange
      '#e74c3c', // Red
      '#3498db', // Blue
      '#2ecc71', // Green
      '#9b59b6', // Purple
      '#f39c12', // Dark orange
      '#1abc9c', // Teal
      '#34495e', // Dark blue-gray
      '#e67e22', // Orange
      '#8e44ad', // Dark purple
      '#16a085', // Dark teal
      '#27ae60', // Dark green
      '#2980b9', // Dark blue
      '#8e44ad', // Dark purple
      '#d35400', // Dark orange
      '#c0392b'  // Dark red
    ];
  }
} 