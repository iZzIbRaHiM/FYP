/**
 * React hook for WebSocket notifications.
 * Provides easy integration of real-time notifications in React components.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import { notificationWebSocket } from '../services/notificationWebSocket';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  priority: string;
  is_read: boolean;
  action_url?: string;
  created_at: string;
}

interface UseNotificationWebSocketOptions {
  autoConnect?: boolean;
  onNotification?: (notification: Notification) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export function useNotificationWebSocket(options: UseNotificationWebSocketOptions = {}) {
  const {
    autoConnect = true,
    onNotification: onNotificationCallback,
    onConnect: onConnectCallback,
    onDisconnect: onDisconnectCallback,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestNotification, setLatestNotification] = useState<Notification | null>(null);
  
  // Use refs to avoid recreating subscriptions
  const onNotificationCallbackRef = useRef(onNotificationCallback);
  const onConnectCallbackRef = useRef(onConnectCallback);
  const onDisconnectCallbackRef = useRef(onDisconnectCallback);

  // Update refs when callbacks change
  useEffect(() => {
    onNotificationCallbackRef.current = onNotificationCallback;
  }, [onNotificationCallback]);

  useEffect(() => {
    onConnectCallbackRef.current = onConnectCallback;
  }, [onConnectCallback]);

  useEffect(() => {
    onDisconnectCallbackRef.current = onDisconnectCallback;
  }, [onDisconnectCallback]);

  // Connect on mount if autoConnect is true
  useEffect(() => {
    if (!autoConnect) {
      return;
    }

    const token = localStorage.getItem('access_token');
    if (token) {
      connect(token);
    }

    return () => {
      disconnect();
    };
  }, [autoConnect]);

  // Setup event listeners
  useEffect(() => {
    // Handle new notifications
    const unsubscribeNotification = notificationWebSocket.onNotification((notification) => {
      setLatestNotification(notification);
      onNotificationCallbackRef.current?.(notification);
    });

    // Handle unread count updates
    const unsubscribeUnreadCount = notificationWebSocket.onUnreadCount((count) => {
      setUnreadCount(count);
    });

    // Handle connection events
    const unsubscribeConnect = notificationWebSocket.onConnect(() => {
      setIsConnected(true);
      onConnectCallbackRef.current?.();
    });

    const unsubscribeDisconnect = notificationWebSocket.onDisconnect(() => {
      setIsConnected(false);
      onDisconnectCallbackRef.current?.();
    });

    return () => {
      unsubscribeNotification();
      unsubscribeUnreadCount();
      unsubscribeConnect();
      unsubscribeDisconnect();
    };
  }, []);

  // Connect function
  const connect = useCallback((token?: string) => {
    const authToken = token || localStorage.getItem('access_token');
    if (!authToken) {
      console.error('No authentication token available');
      return;
    }
    
    notificationWebSocket.connect(authToken);
  }, []);

  // Disconnect function
  const disconnect = useCallback(() => {
    notificationWebSocket.disconnect();
  }, []);

  // Mark notification as read
  const markAsRead = useCallback((notificationId: string) => {
    notificationWebSocket.markAsRead(notificationId);
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(() => {
    notificationWebSocket.markAllAsRead();
  }, []);

  return {
    isConnected,
    unreadCount,
    latestNotification,
    connect,
    disconnect,
    markAsRead,
    markAllAsRead,
  };
}

export default useNotificationWebSocket;
