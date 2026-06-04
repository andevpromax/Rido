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
      console.log('✅ WebSocket connected');
    });

    this.socket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
    });

    this.socket.on('connected', (data: any) => {
      console.log('WebSocket authenticated:', data);
    });

    // Set up event listeners
    this.socket.on('ride:accepted', (data: { ride: Ride; driver: any }) => {
      this.emit('ride:accepted', data);
    });

    this.socket.on('ride:status', (data: { rideId: string; status: string; ride: Ride }) => {
      this.emit('ride:status', data);
    });

    this.socket.on('driver:location', (data: { rideId: string; location: { lat: number; lng: number } }) => {
      this.emit('driver:location', data);
    });

    this.socket.on('ride:no_drivers', (data: { message: string }) => {
      this.emit('ride:no_drivers', data);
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
  requestRide(rideData: {
    pickupLat: number;
    pickupLng: number;
    destinationLat: number;
    destinationLng: number;
    rideType: string;
  }) {
    if (this.socket) {
      this.socket.emit('ride:request', rideData);
    }
  }
}

export const websocketService = new WebSocketService();
