/**
 * CSS Selector Utility Functions
 * Provides utilities for generating semantic CSS selectors for DOM elements
 */

/**
 * Finds the best CSS selector for a given DOM element, prioritizing data-* and aria-* attributes.
 * @param {Element} element The DOM element for which to find a selector.
 * @returns {string} The best CSS selector for the element.
 */
function getBestAccessibilitySelector(element) {
  if (!(element instanceof Element)) {
    throw new Error('Invalid input: The provided input is not a DOM element.');
  }

  const ACCESSIBILITY_ATTRS = [
    'data-',
    'aria-',
    'role',
    'alt',
    'title',
    'for'
  ];

  /**
   * Checks if a given selector uniquely identifies an element in the document.
   * @param {string} selector The CSS selector to test.
   * @returns {boolean} True if the selector is unique, otherwise false.
   */
  const isUnique = (selector) => {
    try {
      return document.querySelectorAll(selector).length === 1;
    } catch (e) {
      return false;
    }
  };

  /**
   * Escapes special characters in a string for use in a CSS selector value.
   * @param {string} value The string to escape.
   * @returns {string} The escaped string.
   */
  const escapeCssValue = (value) => {
    return CSS.escape(value);
  };


  // 1. Prefer a unique ID
  if (element.id) {
    const idSelector = `#${escapeCssValue(element.id)}`;
    if (isUnique(idSelector)) {
      return idSelector;
    }
  }

  const tagName = element.tagName.toLowerCase();
  const attributes = Array.from(element.attributes);

  const preferredAttributes = attributes.filter(attr => {
    return ACCESSIBILITY_ATTRS.some(prefix => attr.name.startsWith(prefix));
  });

  // 2. Try a single preferred attribute
  for (const attr of preferredAttributes) {
    const attrSelector = `[${attr.name}="${escapeCssValue(attr.value)}"]`;
    if (isUnique(`${tagName}${attrSelector}`)) {
      return `${tagName}${attrSelector}`;
    }
  }

  // 3. Try a combination of preferred attributes
  if (preferredAttributes.length > 1) {
    const combinedAttrs = preferredAttributes.map(attr => `[${attr.name}="${escapeCssValue(attr.value)}"]`).join('');
    const combinedSelector = tagName + combinedAttrs;
    if (isUnique(combinedSelector)) {
      return combinedSelector;
    }
  }


  // 4. Traverse up the DOM tree
  let selector = '';
  let currentElement = element;

  while (currentElement && currentElement.nodeType === Node.ELEMENT_NODE) {
    let elementSelector = currentElement.tagName.toLowerCase();
    const currentPreferredAttributes = Array.from(currentElement.attributes).filter(attr => {
        return ACCESSIBILITY_ATTRS.some(prefix => attr.name.startsWith(prefix));
    });

    if (currentElement.id) {
        elementSelector = `#${escapeCssValue(currentElement.id)}`;
    } else if (currentPreferredAttributes.length > 0) {
        elementSelector += currentPreferredAttributes.map(attr => `[${attr.name}="${escapeCssValue(attr.value)}"]`).join('');
    } else {
        let sibling = currentElement;
        let nth = 1;
        while ((sibling = sibling.previousElementSibling)) {
            if (sibling.tagName === currentElement.tagName) {
                nth++;
            }
        }
        if (nth > 1) {
            elementSelector += `:nth-of-type(${nth})`;
        }
    }
    
    selector = selector ? `${elementSelector} > ${selector}` : elementSelector;

    if (isUnique(selector)) {
        return selector;
    }
    currentElement = currentElement.parentElement;
  }

  // 5. Fallback to a basic tag and nth-of-type selector
  let fallbackSelector = tagName;
  let sibling = element;
  let nth = 1;
  while ((sibling = sibling.previousElementSibling)) {
    if (sibling.tagName === element.tagName) {
        nth++;
    }
  }
  if (nth > 1) {
    fallbackSelector += `:nth-of-type(${nth})`;
  }
  
  if (isUnique(fallbackSelector)){
      return fallbackSelector;
  }
  
  // Return the most specific selector found, even if not unique
  return selector;
}