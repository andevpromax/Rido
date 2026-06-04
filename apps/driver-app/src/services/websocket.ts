import { io, Socket } from 'socket.io-client';
import { getApiUrl } from '../constants/config';
import type { Ride } from '../types';

class WebSocketService {
  private socket: Socket | null = null;
  private token: string | null = null;
  private listeners: Map<string, Function[]> = new Map();

  connect(token: string) {
    if (this.socket?.connected) {
      return;
    }

    this.token = token;
    const wsUrl = getApiUrl().replace('/api', '');

    this.socket = io(wsUrl, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5,
    });

    this.socket.on('connect', () => {
      console.log('✅ Driver WebSocket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('❌ Driver WebSocket disconnected');
    });

    this.socket.on('connected', (data: any) => {
      console.log('WebSocket authenticated:', data);
    });

    // Set up event listeners
    this.socket.on('ride:request', (data: { ride: Ride; expiresAt: string }) => {
      this.emit('ride:request', data);
    });

    this.socket.on('ride:cancelled', (data: { rideId: string }) => {
      this.emit('ride:cancelled', data);
    });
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

  // Event emitter pattern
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

  // Emit events to server
  goOnline(location: { lat: number; lng: number }) {
    if (this.socket) {
      this.socket.emit('driver:online', location);
    }
  }

  goOffline() {
    if (this.socket) {
      this.socket.emit('driver:offline', {});
    }
  }

  updateLocation(location: { lat: number; lng: number }) {
    if (this.socket) {
      this.socket.emit('driver:location', location);
    }
  }

  acceptRide(rideId: string) {
    if (this.socket) {
      this.socket.emit('ride:accept', { rideId });
    }
  }

  rejectRide(rideId: string, reason?: string) {
    if (this.socket) {
      this.socket.emit('ride:reject', { rideId, reason });
    }
  }

  updateRideStatus(rideId: string, status: string) {
    if (this.socket) {
      this.socket.emit('ride:status', { rideId, status });
    }
  }
}

export const websocketService = new WebSocketService();
