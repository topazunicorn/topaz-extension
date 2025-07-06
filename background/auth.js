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
    console.log("🔐 AUTH: Initializing auth system...");
    console.log("🔐 AUTH: Initial state before loading:", {
      isAuthenticated: this.state.isAuthenticated,
      hasUser: !!this.state.user
    });
    
    await this.loadFromStorage();

    console.log("🔐 AUTH: Initialization complete:", {
      isAuthenticated: this.state.isAuthenticated,
      hasUser: !!this.state.user
    });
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

      console.log("📦 AUTH: Loaded from storage:", {
        isAuthenticated: this.state.isAuthenticated,
        hasUser: !!this.state.user,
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
        [this.STORAGE_KEYS.USER_DATA]: this.state.user,
      };

      await chrome.storage.local.set(dataToSave);
      console.log("💾 AUTH: Saved to storage");
    } catch (error) {
      console.error("❌ AUTH: Failed to save to storage:", error);
    }
  },

  async notifyAuthStateChange() {
    console.log("📢 AUTH: Notifying auth state change:", {
      isAuthenticated: this.state.isAuthenticated,
      hasUser: !!this.state.user
    });
    
    try {
      chrome.runtime.sendMessage({
        type: "AUTH_STATE_CHANGE",
        isAuthenticated: this.state.isAuthenticated,
        user: this.state.user,
      });
      console.log("📢 AUTH: Auth state change notification sent successfully");
    } catch (error) {
      console.error("❌ AUTH: Failed to send auth state change notification:", error);
    }
  },

  // Clear all auth data
  async clearAuthState() {
    console.log("🗑️ AUTH: Clearing auth state:", {
      wasAuthenticated: this.state.isAuthenticated,
      hadUser: !!this.state.user,
      storageKeys: Object.values(this.STORAGE_KEYS)
    });
    
    try {
      const keys = Object.values(this.STORAGE_KEYS);
      await chrome.storage.local.remove(keys);
      console.log("🗑️ AUTH: Removed auth data from storage");

      this.state = {
        isAuthenticated: false,
        user: null
      };

      console.log("🗑️ AUTH: Auth state cleared successfully:", {
        isAuthenticated: this.state.isAuthenticated,
        hasUser: !!this.state.user
      });
      
      await this.notifyAuthStateChange();
    } catch (error) {
      console.error("❌ AUTH: Failed to clear auth state:", error);
    }
  },


  // Set auth data after successful login
  async setAuthData(authData) {
    console.log("🔐 AUTH: Setting auth data:", {
      hasUser: !!authData.user,
      providedKeys: Object.keys(authData)
    });
    
    try {
      const previousState = { ...this.state };
      
      this.state = {
        isAuthenticated: true,
        user: authData.user || this.state.user // Use user data
      };

      console.log("🔐 AUTH: State updated:", {
        previouslyAuthenticated: previousState.isAuthenticated,
        nowAuthenticated: this.state.isAuthenticated,
        userDataChanged: JSON.stringify(previousState.user) !== JSON.stringify(this.state.user)
      });

      await this.saveToStorage();
      console.log("✅ AUTH: Auth data set successfully");
      await this.notifyAuthStateChange();
    } catch (error) {
      console.error("❌ AUTH: Failed to set auth data:", error);
    }
  },

  getAuthHeaders() {
    const headers = {
      "Content-Type": "application/json",
    };

    console.log("🔑 AUTH: Generated headers for cookie-based auth:", {
      isAuthenticated: this.state.isAuthenticated,
      contentType: headers["Content-Type"]
    });

    return headers;
  },

  // Check authentication status and fetch profile data from server
  async checkAuthStatus() {
    console.log("🔍 AUTH: Checking auth status...", {
      currentAuthState: this.state.isAuthenticated,
      endpoint: `https://${this.stagingWebsite}/api/auth-status`
    });
    
    try {
      const response = await fetch(`https://${this.stagingWebsite}/api/auth-status`, {
        method: "GET",
        headers: this.getAuthHeaders(),
        credentials: "include",
      });

      console.log("🔍 AUTH: Auth status response:", {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log("🔍 AUTH: Auth status data:", {
        serverSaysAuthenticated: data.isAuthenticated,
        localAuthState: this.state.isAuthenticated,
        needsStateSync: data.isAuthenticated !== this.state.isAuthenticated,
        serverHasUser: !!data.user
      });
      
      if (data.isAuthenticated) {
        if (!this.state.isAuthenticated) {
          console.log("🔍 AUTH: Server says authenticated but local state says not - syncing");
          await this.setAuthData({
            user: data.user,
          });
        } else {
          // Even if already authenticated, update user data if server provides new data
          if (data.user) {
            if (JSON.stringify(data.user) !== JSON.stringify(this.state.user)) {
              console.log("🔍 AUTH: Server provided updated user data - syncing");
              await this.setAuthData({
                user: data.user,
              });
            }
          }
        }
      } else {
        if (this.state.isAuthenticated) {
          console.log("🔍 AUTH: Server says not authenticated but local state says authenticated - clearing");
          await this.clearAuthState();
        }
      }
      
      console.log("🔍 AUTH: Auth status check complete:", {
        finalAuthState: this.state.isAuthenticated,
        serverAuthState: data.isAuthenticated
      });
      
      return data;
    } catch (error) {
      console.error("❌ AUTH: Status check failed:", error);

      return {
        isAuthenticated: this.state.isAuthenticated,
        error: error.message,
      };
    }
  },

  // Open login page in new tab
  async login() {
    console.log("🔐 AUTH: Login initiated");
    
    try {
      const loginUrl = `https://${this.stagingWebsite}/login`;
      console.log("🔐 AUTH: Opening login page:", loginUrl);
      
      chrome.tabs.create({ url: loginUrl });
      
      console.log("✅ AUTH: Login tab opened successfully");
      return { success: true };
    } catch (error) {
      console.error("❌ AUTH: Failed to open login tab:", error);
      return { success: false, error: error.message };
    }
  },

  // Make authenticated API request
  async makeAuthenticatedRequest(endpoint, options = {}) {
    console.log("🌐 AUTH: Making authenticated request:", {
      endpoint: endpoint,
      method: options.method || 'GET',
      isAuthenticated: this.state.isAuthenticated
    });
    
    if (!this.state.isAuthenticated) {
      console.error("❌ AUTH: User not authenticated for request");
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

    console.log("🌐 AUTH: Request details:", {
      url: url,
      method: finalOptions.method || 'GET',
      credentialsMode: finalOptions.credentials,
      usingCookieAuth: true
    });

    try {
      const response = await fetch(url, finalOptions);

      console.log("🌐 AUTH: Response received:", {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok,
        endpoint: endpoint
      });

      if (response.status === 401) {
        console.log("🔄 AUTH: Got 401, clearing auth state");
        await this.clearAuthState();
        throw new Error("Authentication failed - please log in again");
      }

      return response;
    } catch (error) {
      console.error("❌ AUTH: Authenticated request failed:", {
        error: error.message,
        endpoint: endpoint,
        url: url
      });
      throw error;
    }
  },

  async logout() {
    console.log("🔓 AUTH: Logout initiated:", {
      wasAuthenticated: this.state.isAuthenticated,
      hadUser: !!this.state.user
    });
    
    try {
      // Open logout page in new tab
      console.log("🔓 AUTH: Opening logout page in new tab...");
      const logoutUrl = `https://${this.stagingWebsite}/logout`;
      chrome.tabs.create({ url: logoutUrl });
      
      console.log("✅ AUTH: Logout tab opened successfully");
    } catch (error) {
      console.log("⚠️ AUTH: Failed to open logout tab:", error.message);
    }
    
    await this.clearAuthState();
    
    console.log("🔓 AUTH: Logout completed:", {
      isAuthenticated: this.state.isAuthenticated,
      hasUser: !!this.state.user
    });
    
    return { success: true };
  },

};

export default Auth;
