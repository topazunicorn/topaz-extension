const Auth = {
  // Storage keys
  STORAGE_KEYS: {
    AUTH_STATE: "topaz_auth_state",
    ACCESS_TOKEN: "topaz_access_token",
  },
  stagingWebsite: "preview.topazblock.com",

  // Current auth state
  state: {
    isAuthenticated: false,
    accessToken: null,
    profileData: null,
  },

  // Initialize auth system
  async init() {
    console.log("🔐 AUTH: Initializing auth system...");
    await this.loadFromStorage();

    console.log("🔐 AUTH: Initialization complete:", {
      isAuthenticated: this.state.isAuthenticated,
      hasToken: !!this.state.accessToken,
    });
  },

  // Load auth state from Chrome storage
  async loadFromStorage() {
    try {
      const keys = Object.values(this.STORAGE_KEYS);
      const result = await chrome.storage.local.get(keys);

      this.state = {
        isAuthenticated: result[this.STORAGE_KEYS.AUTH_STATE] || false,
        accessToken: result[this.STORAGE_KEYS.ACCESS_TOKEN] || null,
        profileData: result[this.STORAGE_KEYS.PROFILE_DATA] || null,
      };

      console.log("📦 AUTH: Loaded from storage:", {
        isAuthenticated: this.state.isAuthenticated,
        hasToken: !!this.state.accessToken,
      });
    } catch (error) {
      console.error("❌ AUTH: Failed to load from storage:", error);
    }
  },

  // Save auth state to Chrome storage
  async saveToStorage() {
    try {
      const dataToSave = {
        [this.STORAGE_KEYS.AUTH_STATE]: this.state.isAuthenticated,
        [this.STORAGE_KEYS.ACCESS_TOKEN]: this.state.accessToken,
      };

      await chrome.storage.local.set(dataToSave);
      console.log("💾 AUTH: Saved to storage");
    } catch (error) {
      console.error("❌ AUTH: Failed to save to storage:", error);
    }
  },

  async notifyAuthStateChange() {
    chrome.runtime.sendMessage({
      type: "AUTH_STATE_CHANGE",
      isAuthenticated: this.state.isAuthenticated,
      accessToken: this.state.accessToken,
    });
  },

  // Clear all auth data
  async clearAuthState() {
    try {
      const keys = Object.values(this.STORAGE_KEYS);
      await chrome.storage.local.remove(keys);

      this.state = {
        isAuthenticated: false,
        accessToken: null,
      };

      console.log("🗑️ AUTH: Cleared auth state");
      this.notifyAuthStateChange();
    } catch (error) {
      console.error("❌ AUTH: Failed to clear auth state:", error);
    }
  },


  // Set auth data after successful login
  async setAuthData(authData) {
    try {
      this.state = {
        isAuthenticated: true,
        accessToken: authData.accessToken || authData.access_token || null,
      };

      await this.saveToStorage();
      console.log("✅ AUTH: Auth data set successfully");
      this.notifyAuthStateChange();
    } catch (error) {
      console.error("❌ AUTH: Failed to set auth data:", error);
    }
  },

  getAuthHeaders() {
    const headers = {
      "Content-Type": "application/json",
    };

    if (this.state.accessToken) {
      headers["Authorization"] = `Bearer ${this.state.accessToken}`;
    }

    return headers;
  },

  async checkAuthStatus() {
    try {
      const response = await fetch(`http://${this.stagingWebsite}/api/auth-status`, {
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
            accessToken: this.state.accessToken, // Keep existing token
          });
        }
      } else {
        if (this.state.isAuthenticated) {
          await this.clearAuthState();
        }
      }
      return data;
    } catch (error) {
      console.error("❌ AUTH: Status check failed:", error);

      return {
        isAuthenticated: this.state.isAuthenticated,
        error: error.message,
      };
    }
  },

  // Make authenticated API request
  async makeAuthenticatedRequest(endpoint, options = {}) {
    if (!this.state.accessToken) {
      throw new Error("No access token available");
    }

    const url = `http://${this.stagingWebsite}${endpoint}`;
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
        console.log("🔄 AUTH: Got 401, clearing auth state");
        await this.clearAuthState();
        throw new Error("Authentication failed - please log in again");
      }

      return response;
    } catch (error) {
      console.error("❌ AUTH: Authenticated request failed:", error);
      throw error;
    }
  },

  // Get current auth state (for other parts of extension)
  getAuthState() {
    return {
      isAuthenticated: this.state.isAuthenticated,
    };
  },

  async logout() {
    await this.clearAuthState();
    return { success: true };
  },

  async getProfileData() {
    // Return cached profile data if it exists
    if (this.state.profileData) {
      return this.state.profileData;
    }

    // If not cached, fetch from server
    try {
      const response = await this.makeAuthenticatedRequest('/api/user-info');
      
      if (response.ok) {
        const data = await response.json();
        // Cache the profile data
        this.state.profileData = data.user;
        return this.state.profileData;
      } else {
        console.error('Failed to fetch profile data:', response.status, response.statusText);
        return null;
      }
    } catch (error) {
      console.error('Error fetching profile data:', error);
      return null;
    }
  },
};

export default Auth;
