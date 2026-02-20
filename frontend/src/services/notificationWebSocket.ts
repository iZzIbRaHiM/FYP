/**
 * WebSocket service for real-time notifications.
 * Manages WebSocket connection and notification events.
 */

type NotificationCallback = (notification: any) => void;
type UnreadCountCallback = (count: number) => void;
type ConnectionCallback = () => void;

interface WebSocketMessage {
  type: string;
  notification?: any;
  count?: number;
  message?: string;
}

class NotificationWebSocketService {
  private ws: WebSocket | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 3000;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  
  // Callbacks
  private notificationCallbacks: NotificationCallback[] = [];
  private unreadCountCallbacks: UnreadCountCallback[] = [];
  private connectionCallbacks: ConnectionCallback[] = [];
  private disconnectionCallbacks: ConnectionCallback[] = [];

  /**
   * Connect to the WebSocket server.
   * @param token - JWT access token for authentication
   */
  connect(token: string): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      console.log('WebSocket already connected');
      return;
    }

    try {
      // Determine WebSocket URL based on environment
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = process.env.REACT_APP_WS_URL || 'localhost:8000';
      const wsUrl = `${protocol}//${host}/ws/notifications/?token=${token}`;

      console.log('Connecting to WebSocket:', wsUrl.replace(token, '***'));
      
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = this.handleOpen.bind(this);
      this.ws.onmessage = this.handleMessage.bind(this);
      this.ws.onerror = this.handleError.bind(this);
      this.ws.onclose = this.handleClose.bind(this);
      
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      this.scheduleReconnect(token);
    }
  }

  /**
   * Disconnect from the WebSocket server.
   */
  disconnect(): void {
    console.log('Disconnecting WebSocket');
    
    // Clear timers
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    
    // Close connection
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    
    this.reconnectAttempts = 0;
  }

  /**
   * Mark a notification as read.
   */
  markAsRead(notificationId: string): void {
    this.send({
      command: 'mark_read',
      notification_id: notificationId,
    });
  }

  /**
   * Mark all notifications as read.
   */
  markAllAsRead(): void {
    this.send({
      command: 'mark_all_read',
    });
  }

  /**
   * Subscribe to notification events.
   */
  onNotification(callback: NotificationCallback): () => void {
    this.notificationCallbacks.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.notificationCallbacks = this.notificationCallbacks.filter(
        cb => cb !== callback
      );
    };
  }

  /**
   * Subscribe to unread count updates.
   */
  onUnreadCount(callback: UnreadCountCallback): () => void {
    this.unreadCountCallbacks.push(callback);
    
    return () => {
      this.unreadCountCallbacks = this.unreadCountCallbacks.filter(
        cb => cb !== callback
      );
    };
  }

  /**
   * Subscribe to connection events.
   */
  onConnect(callback: ConnectionCallback): () => void {
    this.connectionCallbacks.push(callback);
    
    return () => {
      this.connectionCallbacks = this.connectionCallbacks.filter(
        cb => cb !== callback
      );
    };
  }

  /**
   * Subscribe to disconnection events.
   */
  onDisconnect(callback: ConnectionCallback): () => void {
    this.disconnectionCallbacks.push(callback);
    
    return () => {
      this.disconnectionCallbacks = this.disconnectionCallbacks.filter(
        cb => cb !== callback
      );
    };
  }

  /**
   * Check if WebSocket is connected.
   */
  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  // Private methods

  private handleOpen(): void {
    console.log('WebSocket connected');
    this.reconnectAttempts = 0;
    
    // Start heartbeat
    this.startHeartbeat();
    
    // Notify connection callbacks
    this.connectionCallbacks.forEach(callback => callback());
  }

  private handleMessage(event: MessageEvent): void {
    try {
      const data: WebSocketMessage = JSON.parse(event.data);
      
      switch (data.type) {
        case 'connection_established':
          console.log('WebSocket connection established:', data.message);
          break;
          
        case 'notification':
          if (data.notification) {
            this.notificationCallbacks.forEach(callback => 
              callback(data.notification)
            );
          }
          break;
          
        case 'unread_count':
          if (typeof data.count === 'number') {
            this.unreadCountCallbacks.forEach(callback => 
              callback(data.count!)
            );
          }
          break;
          
        case 'pong':
          // Heartbeat response
          break;
          
        default:
          console.log('Unknown WebSocket message type:', data.type);
      }
    } catch (error) {
      console.error('Error parsing WebSocket message:', error);
    }
  }

  private handleError(error: Event): void {
    console.error('WebSocket error:', error);
  }

  private handleClose(event: CloseEvent): void {
    console.log('WebSocket closed:', event.code, event.reason);
    
    this.ws = null;
    
    // Stop heartbeat
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    
    // Notify disconnection callbacks
    this.disconnectionCallbacks.forEach(callback => callback());
    
    // Attempt to reconnect if not a normal closure
    if (event.code !== 1000) {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(token?: string): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    if (this.reconnectTimer) {
      return; // Already scheduled
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * this.reconnectAttempts;

    console.log(
      `Scheduling reconnect attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts} in ${delay}ms`
    );

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      
      // Get token from localStorage if not provided
      const storedToken = token || localStorage.getItem('access_token');
      if (storedToken) {
        this.connect(storedToken);
      } else {
        console.error('No token available for reconnection');
      }
    }, delay);
  }

  private send(data: any): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.warn('Cannot send message: WebSocket not connected');
    }
  }

  private startHeartbeat(): void {
    // Send ping every 30 seconds to keep connection alive
    this.heartbeatTimer = setInterval(() => {
      this.send({
        command: 'ping',
        timestamp: Date.now(),
      });
    }, 30000);
  }
}

// Singleton instance
export const notificationWebSocket = new NotificationWebSocketService();

export default notificationWebSocket;
