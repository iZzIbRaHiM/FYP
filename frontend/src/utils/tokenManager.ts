/**
 * Secure Token Management System
 * Handles JWT tokens with enhanced security measures
 */

interface TokenData {
  access: string;
  refresh: string;
  expiresAt: number;
}

class SecureTokenManager {
  private static readonly ACCESS_TOKEN_KEY = 'access_token';
  private static readonly REFRESH_TOKEN_KEY = 'refresh_token';
  private static readonly TOKEN_EXPIRES_KEY = 'token_expires_at';
  private static readonly SESSION_TIMEOUT = 24 * 60 * 60 * 1000; // 24 hours
  private static readonly REFRESH_THRESHOLD = 5 * 60 * 1000; // Refresh if expires within 5 minutes

  /**
   * Store tokens securely
   */
  static setTokens(accessToken: string, refreshToken: string): void {
    try {
      // Calculate expiration time (assuming 1 hour for access token)
      const expiresAt = Date.now() + (60 * 60 * 1000); // 1 hour
      
      localStorage.setItem(this.ACCESS_TOKEN_KEY, accessToken);
      localStorage.setItem(this.REFRESH_TOKEN_KEY, refreshToken);
      localStorage.setItem(this.TOKEN_EXPIRES_KEY, expiresAt.toString());
      
      // Set session timeout
      this.setSessionTimeout();
    } catch (error) {
      console.error('Failed to store tokens:', error);
      throw new Error('Token storage failed');
    }
  }

  /**
   * Get access token if valid
   */
  static getAccessToken(): string | null {
    try {
      const token = localStorage.getItem(this.ACCESS_TOKEN_KEY);
      const expiresAt = localStorage.getItem(this.TOKEN_EXPIRES_KEY);
      
      if (!token || !expiresAt) {
        return null;
      }

      // Check if token is expired
      if (Date.now() >= parseInt(expiresAt)) {
        this.clearTokens();
        return null;
      }

      return token;
    } catch (error) {
      console.error('Failed to get access token:', error);
      return null;
    }
  }

  /**
   * Get refresh token
   */
  static getRefreshToken(): string | null {
    try {
      return localStorage.getItem(this.REFRESH_TOKEN_KEY);
    } catch (error) {
      console.error('Failed to get refresh token:', error);
      return null;
    }
  }

  /**
   * Check if token needs refresh
   */
  static needsRefresh(): boolean {
    try {
      const expiresAt = localStorage.getItem(this.TOKEN_EXPIRES_KEY);
      if (!expiresAt) return true;
      
      return Date.now() >= (parseInt(expiresAt) - this.REFRESH_THRESHOLD);
    } catch (error) {
      return true;
    }
  }

  /**
   * Clear all tokens
   */
  static clearTokens(): void {
    try {
      localStorage.removeItem(this.ACCESS_TOKEN_KEY);
      localStorage.removeItem(this.REFRESH_TOKEN_KEY);
      localStorage.removeItem(this.TOKEN_EXPIRES_KEY);
      localStorage.removeItem('user');
      this.clearSessionTimeout();
    } catch (error) {
      console.error('Failed to clear tokens:', error);
    }
  }

  /**
   * Validate token format (basic JWT structure check)
   */
  static isValidTokenFormat(token: string): boolean {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return false;
      
      // Check if parts are base64 encoded
      parts.forEach(part => {
        atob(part.replace(/-/g, '+').replace(/_/g, '/'));
      });
      
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get token payload (without verification)
   */
  static getTokenPayload(token: string): any {
    try {
      if (!this.isValidTokenFormat(token)) return null;
      
      const payload = token.split('.')[1];
      const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
      return JSON.parse(decoded);
    } catch (error) {
      return null;
    }
  }

  /**
   * Check if user session is valid
   */
  static isSessionValid(): boolean {
    const token = this.getAccessToken();
    const refreshToken = this.getRefreshToken();
    
    return !!(token && refreshToken && this.isValidTokenFormat(token));
  }

  /**
   * Set session timeout to automatically logout user
   */
  private static setSessionTimeout(): void {
    this.clearSessionTimeout();
    
    const timeoutId = setTimeout(() => {
      this.clearTokens();
      window.location.href = '/login?session=expired';
    }, this.SESSION_TIMEOUT);
    
    // Store timeout ID for cleanup
    (window as any).__sessionTimeoutId = timeoutId;
  }

  /**
   * Clear session timeout
   */
  private static clearSessionTimeout(): void {
    if ((window as any).__sessionTimeoutId) {
      clearTimeout((window as any).__sessionTimeoutId);
      delete (window as any).__sessionTimeoutId;
    }
  }

  /**
   * Update token expiration time
   */
  static updateTokenExpiration(newAccessToken: string): void {
    try {
      const payload = this.getTokenPayload(newAccessToken);
      if (payload && payload.exp) {
        // Use JWT exp claim if available
        const expiresAt = payload.exp * 1000; // Convert to milliseconds
        localStorage.setItem(this.TOKEN_EXPIRES_KEY, expiresAt.toString());
      } else {
        // Fallback to 1 hour from now
        const expiresAt = Date.now() + (60 * 60 * 1000);
        localStorage.setItem(this.TOKEN_EXPIRES_KEY, expiresAt.toString());
      }
      
      localStorage.setItem(this.ACCESS_TOKEN_KEY, newAccessToken);
    } catch (error) {
      console.error('Failed to update token expiration:', error);
    }
  }
}

export default SecureTokenManager;
