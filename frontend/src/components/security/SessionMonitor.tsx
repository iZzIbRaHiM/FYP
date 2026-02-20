/**
 * Session Monitor Component
 * Handles session validation, automatic logout, and inactivity detection
 */
import { useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import SecureTokenManager from '../../utils/tokenManager';

interface SessionMonitorProps {
  children: React.ReactNode;
}

const SessionMonitor: React.FC<SessionMonitorProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, logout, loadUser } = useAuthStore();
  const inactivityTimeoutRef = useRef<NodeJS.Timeout>();
  const lastActivityRef = useRef<number>(Date.now());

  // Configuration
  const INACTIVITY_TIMEOUT = 30 * 60 * 1000; // 30 minutes
  const CHECK_INTERVAL = 60 * 1000; // Check every minute
  const PUBLIC_PATHS = ['/', '/about', '/contact', '/login', '/signup'];

  // Handle session validation
  useEffect(() => {
    const validateSession = async () => {
      // Skip validation for public paths
      if (PUBLIC_PATHS.includes(location.pathname)) {
        return;
      }

      // If user should be authenticated but session is invalid
      if (isAuthenticated && !SecureTokenManager.isSessionValid()) {
        console.warn('Invalid session detected, logging out...');
        await logout();
        navigate('/login?session=invalid', { replace: true });
        return;
      }

      // If authenticated but no user data, try to load user
      if (isAuthenticated && !user) {
        try {
          await loadUser();
        } catch (error) {
          console.error('Failed to load user:', error);
          await logout();
          navigate('/login?session=error', { replace: true });
        }
      }
    };

    validateSession();
  }, [location.pathname, isAuthenticated, user, logout, loadUser, navigate]);

  // Handle token refresh check
  useEffect(() => {
    if (!isAuthenticated) return;

    const checkTokenRefresh = () => {
      if (SecureTokenManager.needsRefresh()) {
        // Token will be refreshed automatically by API interceptor on next request
        // We can trigger a lightweight request to refresh it proactively
        loadUser().catch((error: any) => {
          console.error('Proactive token refresh failed:', error);
        });
      }
    };

    const interval = setInterval(checkTokenRefresh, CHECK_INTERVAL);
    return () => clearInterval(interval);
  }, [isAuthenticated, loadUser]);

  // Handle inactivity detection
  useEffect(() => {
    if (!isAuthenticated) return;

    const resetInactivityTimer = () => {
      lastActivityRef.current = Date.now();
      
      if (inactivityTimeoutRef.current) {
        clearTimeout(inactivityTimeoutRef.current);
      }

      inactivityTimeoutRef.current = setTimeout(async () => {
        console.warn('User inactive for too long, logging out...');
        await logout();
        navigate('/login?session=inactive', { replace: true });
      }, INACTIVITY_TIMEOUT);
    };

    const handleActivity = () => {
      resetInactivityTimer();
    };

    // Set up activity listeners
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      document.addEventListener(event, handleActivity, true);
    });

    // Initialize timer
    resetInactivityTimer();

    // Cleanup
    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity, true);
      });
      if (inactivityTimeoutRef.current) {
        clearTimeout(inactivityTimeoutRef.current);
      }
    };
  }, [isAuthenticated, logout, navigate]);

  // Handle browser/tab visibility changes
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleVisibilityChange = async () => {
      if (document.visibilityState === 'visible') {
        // Tab became visible - validate session
        if (!SecureTokenManager.isSessionValid()) {
          await logout();
          navigate('/login?session=expired', { replace: true });
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isAuthenticated, logout, navigate]);

  // Handle beforeunload - warn user about unsaved changes
  useEffect(() => {
    if (!isAuthenticated) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      // Only show warning if user is on a form or has unsaved changes
      const hasUnsavedChanges = document.querySelector('[data-unsaved]');
      if (hasUnsavedChanges) {
        event.preventDefault();
        event.returnValue = 'You have unsaved changes. Are you sure you want to leave?';
        return event.returnValue;
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isAuthenticated]);

  return <>{children}</>;
};

export default SessionMonitor;
