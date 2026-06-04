import { io, Socket } from 'socket.io-client';

class AdminWebSocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private listeners: Map<string, Function[]> = new Map();

  connect(token: string) {
    if (this.socket?.connected) {
      return;
    }

    this.token = token;
    const wsUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:3000';

    this.socket = io(wsUrl, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('✅ Admin WebSocket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Admin WebSocket disconnected');
    });

    // Listen for real-time events
    this.socket.on('ride:created', (data) => this.emit('ride:created', data));
    this.socket.on('ride:updated', (data) => this.emit('ride:updated', data));
    this.socket.on('ride:completed', (data) => this.emit('ride:completed', data));
    this.socket.on('driver:online', (data) => this.emit('driver:online', data));
    this.socket.on('driver:offline', (data) => this.emit('driver:offline', data));
    this.socket.on('driver:location', (data) => this.emit('driver:location', data));
    this.socket.on('stats:update', (data) => this.emit('stats:update', data));
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.listeners.clear();
  }

  isConnected(): boolean {
    return this.socket?.connected || false;
  }

  on(event: string, callback: Function) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event)!.push(callback);
  }

  off(event: string, callback: Function) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      const index = eventListeners.indexOf(callback);
      if (index > -1) {
        eventListeners.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: any) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => callback(data));
    }
  }
}

export const adminWebSocketService = new AdminWebSocketService();
