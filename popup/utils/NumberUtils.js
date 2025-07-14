export class NumberUtils {
  static formatNumber(num) {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + "M";
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + "K";
    }
    return num.toString();
  }

  static animateNumber(element, from, to, duration = 800) {
    if (from === to) return;

    const startTime = performance.now();
    const difference = to - from;

    const updateNumber = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easedProgress = 1 - Math.pow(1 - progress, 3);
      const currentValue = Math.round(from + difference * easedProgress);

      element.textContent = NumberUtils.formatNumber(currentValue);

      if (progress < 1) {
        requestAnimationFrame(updateNumber);
      } else {
        element.textContent = NumberUtils.formatNumber(to);
      }
    };

    requestAnimationFrame(updateNumber);
  }

  static parseNumberFromElement(element) {
    return parseInt(element.textContent) || 0;
  }
} 