const Auth = {
  // Storage keys
  STORAGE_KEYS: {
    AUTH_STATE: "topaz_auth_state",
    USER_DATA: "topaz_user_data",
  },
  stagingWebsite: "preview.topazblock.com",

  // Current auth state
  state: {
    isAuthenticated: false,
    user: null,
  },

  // Initialize auth system
  async init() {
    await this.loadFromStorage();
  },

  // Load auth state from Chrome storage
  async loadFromStorage() {
    try {
      const keys = Object.values(this.STORAGE_KEYS);
      const result = await chrome.storage.local.get(keys);

      this.state = {
        isAuthenticated: result[this.STORAGE_KEYS.AUTH_STATE] || false,
        user: result[this.STORAGE_KEYS.USER_DATA] || null,
      };
    } catch (error) {
      console.error("❌ AUTH: Failed to load from storage:", error);
    }
  },

  // Save auth state to Chrome storage
  async saveToStorage() {
    try {
      const dataToSave = {
        [this.STORAGE_KEYS.AUTH_STATE]: this.state.isAuthenticated,
        [this.STORAGE_KEYS.USER_DATA]: this.state.user,
      };

      await chrome.storage.local.set(dataToSave);
    } catch (error) {
      console.error("❌ AUTH: Failed to save to storage:", error);
    }
  },

  async notifyAuthStateChange() {
    try {
      chrome.runtime.sendMessage({
        type: "AUTH_STATE_CHANGE",
        isAuthenticated: this.state.isAuthenticated,
        user: this.state.user,
      });
    } catch (error) {
      console.error("❌ AUTH: Failed to send auth state change notification:", error);
    }
  },

  // Clear all auth data
  async clearAuthState() {
    try {
      const keys = Object.values(this.STORAGE_KEYS);
      await chrome.storage.local.remove(keys);

      this.state = {
        isAuthenticated: false,
        user: null
      };
      
      await this.notifyAuthStateChange();
    } catch (error) {
      console.error("❌ AUTH: Failed to clear auth state:", error);
    }
  },

  // Set auth data after successful login
  async setAuthData(authData) {
    try {
      const previousState = { ...this.state };
      
      this.state = {
        isAuthenticated: true,
        user: authData.user || this.state.user
      };

      await this.saveToStorage();
      await this.notifyAuthStateChange();
    } catch (error) {
      console.error("❌ AUTH: Failed to set auth data:", error);
    }
  },

  getAuthHeaders() {
    const headers = {
      "Content-Type": "application/json",
    };

    return headers;
  },

  // Check authentication status and fetch profile data from server
  async checkAuthStatus() {
    try {
      const response = await fetch(`https://${this.stagingWebsite}/api/auth-status`, {
        method: "GET",
        headers: this.getAuthHeaders(),
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.isAuthenticated) {
        if (!this.state.isAuthenticated) {
          await this.setAuthData({
            user: data.user,
          });
        } else {
          if (data.user) {
            if (JSON.stringify(data.user) !== JSON.stringify(this.state.user)) {
              await this.setAuthData({
                user: data.user,
              });
            }
          }
        }
      } else {
        if (this.state.isAuthenticated) {
          await this.clearAuthState();
        }
      }
      
      return data;
    } catch (error) {
      return {
        isAuthenticated: this.state.isAuthenticated,
        error: error.message,
      };
    }
  },

  // Open login page in new tab
  async login() {
    try {
      const loginUrl = `https://${this.stagingWebsite}/login`;
      
      chrome.tabs.create({ url: loginUrl });
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  // Make authenticated API request
  async makeAuthenticatedRequest(endpoint, options = {}) {
    if (!this.state.isAuthenticated) {
      await this.clearAuthState();
      throw new Error("User not authenticated");
    }

    const url = `https://${this.stagingWebsite}${endpoint}`;
    const defaultOptions = {
      headers: this.getAuthHeaders(),
      credentials: "include",
    };

    const finalOptions = {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, finalOptions);

      if (response.status === 401) {
        await this.clearAuthState();
        throw new Error("Authentication failed - please log in again");
      }

      return response;
    } catch (error) {
      throw error;
    }
  },

  async logout() {
    try {
      const logoutUrl = `https://${this.stagingWebsite}/logout`;
      chrome.tabs.create({ url: logoutUrl });
    } catch (error) {
      console.log("⚠️ AUTH: Failed to open logout tab:", error.message);
    }
    
    await this.clearAuthState();
    
    return { success: true };
  },

};

export default Auth;
