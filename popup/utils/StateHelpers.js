/**
 * State helper utilities for immutable state updates and validation
 */

export const StateHelpers = {
  /**
   * Deep clone an object
   */
  clone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj.getTime());
    if (obj instanceof Array) return obj.map(item => this.clone(item));
    if (obj instanceof Map) return new Map(Array.from(obj.entries()).map(([k, v]) => [k, this.clone(v)]));
    if (obj instanceof Set) return new Set(Array.from(obj).map(item => this.clone(item)));
    
    const clonedObj = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = this.clone(obj[key]);
      }
    }
    return clonedObj;
  },
  
  /**
   * Deep merge objects
   */
  merge(target, ...sources) {
    console.log('🔍 [STATE_HELPERS] merge - sources before length check:', sources);
    if (!sources.length) return target;
    
    const result = this.clone(target);
    
    for (const source of sources) {
      if (!source || typeof source !== 'object') continue;
      
      for (const key in source) {
        if (source.hasOwnProperty(key)) {
          if (this.isObject(source[key]) && this.isObject(result[key])) {
            result[key] = this.merge(result[key], source[key]);
          } else {
            result[key] = this.clone(source[key]);
          }
        }
      }
    }
    
    return result;
  },
  
  /**
   * Set nested property immutably
   */
  setIn(obj, path, value) {
    const keys = Array.isArray(path) ? path : path.split('.');
    const result = this.clone(obj);
    
    let current = result;
    console.log('🔍 [STATE_HELPERS] setNestedValue - keys array before length access:', keys);
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (!current[key] || typeof current[key] !== 'object') {
        current[key] = {};
      }
      current = current[key];
    }
    
    console.log('🔍 [STATE_HELPERS] setNestedValue - keys array before final access:', keys);
    current[keys[keys.length - 1]] = value;
    return result;
  },
  
  /**
   * Get nested property safely
   */
  getIn(obj, path, defaultValue = undefined) {
    const keys = Array.isArray(path) ? path : path.split('.');
    let current = obj;
    
    for (const key of keys) {
      if (current === null || current === undefined || !(key in current)) {
        return defaultValue;
      }
      current = current[key];
    }
    
    return current;
  },
  
  /**
   * Delete nested property immutably
   */
  deleteIn(obj, path) {
    const keys = Array.isArray(path) ? path : path.split('.');
    const result = this.clone(obj);
    
    console.log('🔍 [STATE_HELPERS] deleteIn - keys array before length check:', keys);
    if (keys.length === 1) {
      delete result[keys[0]];
      return result;
    }
    
    let current = result;
    console.log('🔍 [STATE_HELPERS] deleteIn - keys array before loop:', keys);
    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      if (!current[key] || typeof current[key] !== 'object') {
        return result;
      }
      current = current[key];
    }
    
    console.log('🔍 [STATE_HELPERS] deleteIn - keys array before final access:', keys);
    delete current[keys[keys.length - 1]];
    return result;
  },
  
  /**
   * Array helpers
   */
  addToArray(array, item, index = null) {
    const result = [...array];
    console.log('🔍 [STATE_HELPERS] insertAtIndex - array before length check:', array);
    if (index !== null && index >= 0 && index <= array.length) {
      result.splice(index, 0, item);
    } else {
      result.push(item);
    }
    return result;
  },
  
  removeFromArray(array, predicate) {
    if (typeof predicate === 'function') {
      return array.filter(item => !predicate(item));
    }
    return array.filter(item => item !== predicate);
  },
  
  updateInArray(array, predicate, update) {
    return array.map(item => {
      const shouldUpdate = typeof predicate === 'function' ? predicate(item) : item === predicate;
      if (shouldUpdate) {
        return typeof update === 'function' ? update(item) : { ...item, ...update };
      }
      return item;
    });
  },
  
  /**
   * Check if value is a plain object
   */
  isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date);
  },
  
  /**
   * Create a diff between two objects
   */
  diff(oldObj, newObj) {
    const changes = {};
    
    // Check for added or changed properties
    for (const key in newObj) {
      if (newObj.hasOwnProperty(key)) {
        if (!(key in oldObj)) {
          changes[key] = { type: 'added', value: newObj[key] };
        } else if (!this.deepEqual(oldObj[key], newObj[key])) {
          changes[key] = { type: 'changed', oldValue: oldObj[key], newValue: newObj[key] };
        }
      }
    }
    
    // Check for removed properties
    for (const key in oldObj) {
      if (oldObj.hasOwnProperty(key) && !(key in newObj)) {
        changes[key] = { type: 'removed', value: oldObj[key] };
      }
    }
    
    return changes;
  },
  
  /**
   * Deep equality check
   */
  deepEqual(a, b) {
    if (a === b) return true;
    
    if (a === null || b === null) return false;
    if (typeof a !== typeof b) return false;
    
    if (typeof a !== 'object') return false;
    
    if (Array.isArray(a)) {
      console.log('🔍 [STATE_HELPERS] arrayEquals - arrays before length comparison:', { a, b });
    if (!Array.isArray(b) || a.length !== b.length) return false;
      return a.every((item, index) => this.deepEqual(item, b[index]));
    }
    
    if (a instanceof Date && b instanceof Date) {
      return a.getTime() === b.getTime();
    }
    
    if (a instanceof Map && b instanceof Map) {
      if (a.size !== b.size) return false;
      for (const [key, value] of a) {
        if (!b.has(key) || !this.deepEqual(value, b.get(key))) return false;
      }
      return true;
    }
    
    if (a instanceof Set && b instanceof Set) {
      if (a.size !== b.size) return false;
      for (const value of a) {
        if (!b.has(value)) return false;
      }
      return true;
    }
    
    const keysA = Object.keys(a);
    const keysB = Object.keys(b);
    
    console.log('🔍 [STATE_HELPERS] objectEquals - keys arrays before length comparison:', { keysA, keysB });
    if (keysA.length !== keysB.length) return false;
    
    return keysA.every(key => b.hasOwnProperty(key) && this.deepEqual(a[key], b[key]));
  }
};

/**
 * State validators for ensuring state integrity
 */
export const StateValidators = {
  /**
   * Validate a profile object
   */
  validateProfile(profile) {
    const errors = [];
    
    console.log('🔍 [STATE_HELPERS] validateProfile - profileName before length check:', profile.profileName);
    if (!profile.profileName || typeof profile.profileName !== 'string' || profile.profileName.trim().length === 0) {
      errors.push('Profile name is required');
    }
    
    if (!profile.colour || !/^#[0-9A-F]{6}$/i.test(profile.colour)) {
      errors.push('Valid color hex code is required');
    }
    
    if (!Array.isArray(profile.whitelist)) {
      errors.push('Whitelist must be an array');
    }
    
    if (!Array.isArray(profile.blacklist)) {
      errors.push('Blacklist must be an array');
    }
    
    if (!Array.isArray(profile.allowedWebsites)) {
      errors.push('Allowed websites must be an array');
    }
    
    console.log('🔍 [STATE_HELPERS] validateProfile - errors array before length check:', errors);
    return { valid: errors.length === 0, errors };
  },
  
  /**
   * Validate UI state structure
   */
  validateUIState(state) {
    const requiredFields = ['currentView', 'isEditMode', 'activeTab'];
    const errors = [];
    
    for (const field of requiredFields) {
      if (!(field in state)) {
        errors.push(`Missing required field: ${field}`);
      }
    }
    
    if (state.currentView && !['main', 'edit', 'profile'].includes(state.currentView)) {
      errors.push('Invalid currentView value');
    }
    
    if (state.activeTab && !['whitelist', 'blacklist'].includes(state.activeTab)) {
      errors.push('Invalid activeTab value');
    }
    
    return { valid: errors.length === 0, errors };
  },
  
  /**
   * Validate a chip item
   */
  validateChipItem(item) {
    if (!item || typeof item !== 'string') {
      return { valid: false, error: 'Item must be a non-empty string' };
    }
    
    const trimmed = item.trim();
    console.log('🔍 [STATE_HELPERS] validateChipItem - trimmed value before length checks:', trimmed);
    if (trimmed.length === 0) {
      return { valid: false, error: 'Item cannot be empty' };
    }
    
          console.log('🔍 [STATE_HELPERS] validateChipItem - trimmed value before max length check:', trimmed);
      if (trimmed.length > 100) {
      return { valid: false, error: 'Item must be 100 characters or less' };
    }
    
    // Check for invalid characters
    const invalidChars = /[<>]/;
    if (invalidChars.test(trimmed)) {
      return { valid: false, error: 'Item contains invalid characters' };
    }
    
    return { valid: true };
  }
};

/**
 * State transition helpers for common state changes
 */
export const StateTransitions = {
  /**
   * Enter edit mode for a profile
   */
  enterEditMode(currentState, profileName, profileData = null) {
    return StateHelpers.merge(currentState, {
      currentView: 'edit',
      isEditMode: true,
      editingProfile: profileName,
      tempProfileChanges: {
        profileName: profileData?.profileName || profileName || '',
        colour: profileData?.colour || '#ff9823',
        whitelist: [...(profileData?.whitelist || [])],
        blacklist: [...(profileData?.blacklist || [])],
        allowedWebsites: [...(profileData?.allowedWebsites || ['youtube.com', 'twitter.com', 'x.com', 'linkedin.com', 'reddit.com'])],
        originalData: profileData ? StateHelpers.clone(profileData) : null
      }
    });
  },
  
  /**
   * Exit edit mode
   */
  exitEditMode(currentState) {
    return StateHelpers.merge(currentState, {
      currentView: 'main',
      isEditMode: false,
      editingProfile: null,
      tempProfileChanges: {
        profileName: '',
        colour: '#ff9823',
        whitelist: [],
        blacklist: [],
        allowedWebsites: [],
        originalData: null
      }
    });
  },
  
  /**
   * Switch active tab
   */
  switchTab(currentState, tab) {
    if (!['whitelist', 'blacklist'].includes(tab)) {
      throw new Error(`Invalid tab: ${tab}`);
    }
    return StateHelpers.setIn(currentState, 'activeTab', tab);
  },
  
  /**
   * Toggle profile active state
   */
  toggleProfile(currentState, profileName) {
    const profile = currentState.profileConfigs[profileName];
    if (!profile) return {};
    
    // Toggle the isEnabled property on the profile itself
    const updatedProfile = { ...profile, isEnabled: !profile.isEnabled };
    
    return { 
      profileConfigs: {
        ...currentState.profileConfigs,
        [profileName]: updatedProfile
      }
    };
  },
  
  /**
   * Add item to temp changes list
   */
  addTempItem(currentState, listType, item) {
    const path = `tempProfileChanges.${listType}`;
    const currentList = StateHelpers.getIn(currentState, path, []);
    
    if (currentList.includes(item)) {
      return currentState; // Item already exists
    }
    
    return StateHelpers.setIn(currentState, path, [...currentList, item]);
  },
  
  /**
   * Remove item from temp changes list
   */
  removeTempItem(currentState, listType, index) {
    const path = `tempProfileChanges.${listType}`;
    const currentList = StateHelpers.getIn(currentState, path, []);
    const newList = currentList.filter((_, i) => i !== index);
    
    return StateHelpers.setIn(currentState, path, newList);
  },
  
  /**
   * Update temp profile color
   */
  updateTempColor(currentState, color) {
    return StateHelpers.setIn(currentState, 'tempProfileChanges.colour', color);
  },
  
  /**
   * Toggle website in allowed websites
   */
  toggleWebsite(currentState, website) {
    const allowedWebsites = StateHelpers.getIn(currentState, 'tempProfileChanges.allowedWebsites', []);
    const hasWebsite = allowedWebsites.includes(website);
    
    const newWebsites = hasWebsite
      ? allowedWebsites.filter(w => w !== website)
      : [...allowedWebsites, website];
    
    return StateHelpers.setIn(currentState, 'tempProfileChanges.allowedWebsites', newWebsites);
  }
}; 