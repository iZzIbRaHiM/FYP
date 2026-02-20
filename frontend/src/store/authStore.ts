import create from 'zustand';
import { persist } from 'zustand/middleware';
import apiService from '../services/api';
import SecureTokenManager from '../utils/tokenManager';

export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'patient' | 'dentist' | 'admin';
  phone_number?: string;
  profile_picture?: string;
  is_verified: boolean;
  is_active: boolean;
  last_login?: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  login: (email: string, password: string) => Promise<User>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: any) => Promise<void>;
  loadUser: () => Promise<void>;
  clearError: () => void;
}

const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: SecureTokenManager.getAccessToken(),
      refreshToken: SecureTokenManager.getRefreshToken(),
      isAuthenticated: SecureTokenManager.isSessionValid(),
      isLoading: false,
      error: null,

      login: async (email: string, password: string): Promise<User> => {
        try {
          set({ isLoading: true, error: null });
          
          // Validate inputs
          if (!email || !password) {
            throw new Error('Email and password are required');
          }
          
          const data = await apiService.login(email, password);

          // Validate response
          if (!data.access || !data.refresh) {
            throw new Error('Invalid authentication response');
          }

          // Store tokens securely
          SecureTokenManager.setTokens(data.access, data.refresh);

          // Get user info
          const user = await apiService.getCurrentUser();

          // Validate user data
          if (!user || !user.id || !user.email || !user.role) {
            throw new Error('Invalid user data received');
          }

          set({
            user,
            accessToken: data.access,
            refreshToken: data.refresh,
            isAuthenticated: true,
            isLoading: false,
          });
          
          return user;
        } catch (error: any) {
          // Clear any partially stored data
          SecureTokenManager.clearTokens();
          
          set({
            error: error.response?.data?.detail || error.message || 'Login failed',
            isLoading: false,
            isAuthenticated: false,
            user: null,
            accessToken: null,
            refreshToken: null,
          });
          throw error;
        }
      },

      register: async (data: any) => {
        try {
          set({ isLoading: true, error: null });
          const response = await apiService.register(data);

          // Auto-login after registration
          if (response.access && response.refresh) {
            localStorage.setItem('access_token', response.access);
            localStorage.setItem('refresh_token', response.refresh);

            const user = await apiService.getCurrentUser();

            set({
              user,
              accessToken: response.access,
              refreshToken: response.refresh,
              isAuthenticated: true,
              isLoading: false,
            });
          } else {
            set({ isLoading: false });
          }
        } catch (error: any) {
          set({
            error: error.response?.data?.detail || 'Registration failed',
            isLoading: false,
          });
          throw error;
        }
      },

      logout: async () => {
        try {
          // Attempt to notify server of logout
          const refreshToken = SecureTokenManager.getRefreshToken();
          if (refreshToken) {
            await apiService.logout();
          }
        } catch (error) {
          console.error('Server logout error:', error);
          // Continue with client-side logout even if server fails
        } finally {
          // Always clear client-side data
          SecureTokenManager.clearTokens();
          set({
            user: null,
            accessToken: null,
            refreshToken: null,
            isAuthenticated: false,
            error: null,
          });
        }
      },

      updateProfile: async (data: any) => {
        try {
          set({ isLoading: true, error: null });
          const updatedUser = await apiService.updateProfile(data);
          set({ user: updatedUser, isLoading: false });
        } catch (error: any) {
          set({
            error: error.response?.data?.detail || 'Profile update failed',
            isLoading: false,
          });
          throw error;
        }
      },

      loadUser: async () => {
        try {
          // Check if session is valid
          if (!SecureTokenManager.isSessionValid()) {
            set({ 
              isAuthenticated: false, 
              user: null, 
              accessToken: null, 
              refreshToken: null 
            });
            return;
          }

          set({ isLoading: true });
          const user = await apiService.getCurrentUser();
          
          // Validate user data
          if (!user || !user.id || !user.email || !user.role) {
            throw new Error('Invalid user data');
          }

          set({ 
            user, 
            isAuthenticated: true, 
            isLoading: false,
            accessToken: SecureTokenManager.getAccessToken(),
            refreshToken: SecureTokenManager.getRefreshToken()
          });
        } catch (error) {
          console.error('Load user error:', error);
          // Clear invalid session
          SecureTokenManager.clearTokens();
          set({ 
            isAuthenticated: false, 
            user: null, 
            isLoading: false,
            accessToken: null,
            refreshToken: null
          });
        }
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Export both as default and named export
export { useAuthStore };
export default useAuthStore;

