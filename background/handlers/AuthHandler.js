// Constants and logger are now globally available from previous scripts

/**
 * AuthHandler - Handles authentication-related messages
 */
class AuthHandler {
  constructor(eventBus, stateManager, api) {
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.api = api;
    this.logger = createLogger('AuthHandler');
  }

  getHandlers() {
    return {
      [MESSAGE_TYPES.GET_AUTH_STATE]: this.handleGetAuthState.bind(this),
      [MESSAGE_TYPES.LOGIN]: this.handleLogin.bind(this),
      [MESSAGE_TYPES.LOGOUT]: this.handleLogout.bind(this),
      [MESSAGE_TYPES.AUTH_STATE_CHANGE]: this.handleAuthStateChange.bind(this),
      [MESSAGE_TYPES.MAKE_AUTHENTICATED_REQUEST]: this.handleMakeAuthenticatedRequest.bind(this)
    };
  }


  async handleGetAuthState(message, sender) {
    this.logger.debug('Get auth state requested');

    try {
      const authStatus = await this.api.checkAuthStatus();
      
      this.logger.info('Auth state retrieved', {
        isAuthenticated: this.api.authState.isAuthenticated
      });

      if (!this.api.authState.isAuthenticated) {
        this.eventBus.emit(EVENTS.EXTENSION_DISABLED);
      }

      return {
        authState: {
          isAuthenticated: this.api.authState.isAuthenticated,
          user: this.api.authState.user
        }
      };
    } catch (error) {
      this.logger.error('Failed to get auth state', error);
      throw error;
    }
  }

  /**
   * Handle login message
   */
  async handleLogin(message, sender) {
    this.logger.debug('Login requested');

    try {
      const result = await this.api.login();
      
      if (result.success) {
        this.eventBus.emit(EVENTS.AUTH_LOGIN_SUCCESS, {
          user: this.api.authState.user
        });
        this.logger.info('Login initiated successfully');
      } else {
        this.logger.error('Login failed', result.error);
      }

      return {
        message: result.success ? 'Login initiated' : 'Login failed',
        error: result.error
      };
    } catch (error) {
      this.logger.error('Login error', error);
      throw error;
    }
  }

  /**
   * Handle logout message
   */
  async handleLogout(message, sender) {
    this.logger.debug('Logout requested');

    try {
      const result = await this.api.logout();
      
      if (result.success) {
        // Update state manager
        await this.stateManager.setAuthenticated(false);
        
        this.eventBus.emit(EVENTS.AUTH_LOGOUT_SUCCESS, {});
        this.logger.info('Logout successful');
      } else {
        this.logger.error('Logout failed', result.error);
      }

      return {
        message: result.success ? 'Logout successful' : 'Logout failed',
        error: result.error
      };
    } catch (error) {
      this.logger.error('Logout error', error);
      throw error;
    }
  }

  /**
   * Handle auth state change message
   */
  async handleAuthStateChange(message, sender) {
    this.logger.debug('Auth state change', {
      isAuthenticated: message.isAuthenticated
    });

    if (message.isAuthenticated === undefined) {
      throw new Error('Missing auth state');
    }

    try {
      // Update state manager
      await this.stateManager.setAuthenticated(
        message.isAuthenticated,
        message.user || null
      );

      this.logger.info('Auth state updated', {
        isAuthenticated: message.isAuthenticated
      });

      return {
        message: 'Auth state updated'
      };
    } catch (error) {
      this.logger.error('Failed to update auth state', error);
      throw error;
    }
  }

  /**
   * Handle make authenticated request message
   */
  async handleMakeAuthenticatedRequest(message, sender) {
    this.logger.debug('Authenticated request', {
      endpoint: message.endpoint
    });

    if (!message.endpoint) {
      throw new Error('Missing endpoint');
    }

    try {
      const response = await this.api.makeAuthenticatedRequest(
        message.endpoint,
        message.options || {}
      );
      
      const data = await response.json();
      
      this.logger.info('Authenticated request successful', {
        endpoint: message.endpoint,
        status: response.status
      });

      return { data };
    } catch (error) {
      this.logger.error('Authenticated request failed', error);
      throw error;
    }
  }
}

// Make AuthHandler globally available for Firefox compatibility
window.AuthHandler = AuthHandler;