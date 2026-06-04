# WebSocket Events Contract - Real-time Communication

WebSocket URL: `ws://localhost:3000` (or `wss://` for production)

Library: **Socket.IO**

---

## Connection

### Client Connection

```typescript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  auth: {
    token: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  },
  transports: ['websocket', 'polling']
});
```

### Server Authentication

Server validates JWT token on connection:
- If valid → connection accepted, user/driver info attached to socket
- If invalid → connection rejected with error

---

## Rooms

Socket.IO rooms are used to organize communication:

- **`ride:{rideId}`** - Room for a specific ride (rider + driver)
- **`driver:{driverId}`** - Room for a specific driver (receives ride requests)
- **`user:{userId}`** - Room for a specific user (receives updates)
- **`admin`** - Room for all admin panel connections

---

## Events Overview

### From Client to Server

| Event | Sent By | Description |
|-------|---------|-------------|
| `driver:online` | Driver | Driver goes online |
| `driver:offline` | Driver | Driver goes offline |
| `driver:location` | Driver | Driver location update |
| `ride:request` | Rider | Request a new ride |
| `ride:accept` | Driver | Accept a ride request |
| `ride:reject` | Driver | Reject a ride request |
| `ride:cancel` | Rider/Driver | Cancel a ride |
| `ride:arrived` | Driver | Driver arrived at pickup |
| `ride:start` | Driver | Start the trip |
| `ride:complete` | Driver | Complete the trip |

### From Server to Client

| Event | Sent To | Description |
|-------|---------|-------------|
| `ride:request` | Driver | New ride request received |
| `ride:accepted` | Rider | Driver accepted your ride |
| `ride:rejected` | Rider | Driver rejected your ride |
| `ride:cancelled` | Rider/Driver | Ride was cancelled |
| `driver:assigned` | Rider | Driver assigned to your ride |
| `driver:location` | Rider | Driver location update |
| `ride:status` | Rider/Driver | Ride status changed |
| `driver:arrived` | Rider | Driver arrived at pickup |
| `ride:started` | Rider | Trip started |
| `ride:completed` | Rider/Driver | Trip completed |
| `error` | Any | Error occurred |

---

## Detailed Event Specifications

## 1. Driver Goes Online

**Event:** `driver:online`  
**Sent by:** Driver  
**Sent to:** Server

**Payload:**
```typescript
{
  lat: number;    // Current latitude
  lng: number;    // Current longitude
}
```

**Example:**
```typescript
socket.emit('driver:online', {
  lat: 40.7128,
  lng: -74.0060
});
```

**Server Response:**
```typescript
// Acknowledges and updates driver status to ONLINE
// Joins driver to 'driver:{driverId}' room
```

---

## 2. Driver Goes Offline

**Event:** `driver:offline`  
**Sent by:** Driver  
**Sent to:** Server

**Payload:** None

**Example:**
```typescript
socket.emit('driver:offline');
```

**Server Response:**
```typescript
// Updates driver status to OFFLINE
// Leaves 'driver:{driverId}' room
```

---

## 3. Driver Location Update

**Event:** `driver:location`  
**Sent by:** Driver  
**Sent to:** Server

**Payload:**
```typescript
{
  lat: number;
  lng: number;
}
```

**Example:**
```typescript
// Send every 5 seconds when online or on a trip
socket.emit('driver:location', {
  lat: 40.7150,
  lng: -74.0070
});
```

**Server Response:**
```typescript
// Updates driver location in database
// If driver is on a ride, broadcasts to rider:
socket.to(`ride:${rideId}`).emit('driver:location', {
  lat: 40.7150,
  lng: -74.0070,
  timestamp: '2026-06-03T14:35:00Z'
});
```

---

## 4. Ride Request (from Rider)

**Event:** `ride:request`  
**Sent by:** Rider  
**Sent to:** Server

**Payload:**
```typescript
{
  pickupAddress: string;
  pickupLat: number;
  pickupLng: number;
  destinationAddress: string;
  destinationLat: number;
  destinationLng: number;
  rideType: 'ECONOMY' | 'COMFORT' | 'XL';
}
```

**Example:**
```typescript
socket.emit('ride:request', {
  pickupAddress: '123 Main St, New York, NY',
  pickupLat: 40.7128,
  pickupLng: -74.0060,
  destinationAddress: '456 Park Ave, New York, NY',
  destinationLat: 40.7580,
  destinationLng: -73.9855,
  rideType: 'ECONOMY'
});
```

**Server Process:**
1. Create ride in database with status `REQUESTED`
2. Find available drivers nearby (matching algorithm)
3. Send request to nearest driver
4. Join rider to `ride:{rideId}` room

**Server Response to Rider:**
```typescript
socket.emit('ride:created', {
  rideId: 'ride-uuid',
  status: 'REQUESTED',
  message: 'Searching for nearby drivers...'
});
```

**Server to Driver (nearest available):**
```typescript
socket.to(`driver:${driverId}`).emit('ride:request', {
  rideId: 'ride-uuid',
  rider: {
    id: 'user-uuid',
    name: 'John Doe',
    photoUrl: 'https://...',
    rating: 4.9
  },
  pickupAddress: '123 Main St, New York, NY',
  pickupLat: 40.7128,
  pickupLng: -74.0060,
  destinationAddress: '456 Park Ave, New York, NY',
  estimatedDistance: 8.5,
  estimatedDuration: 15,
  estimatedEarnings: 18.50,
  expiresAt: '2026-06-03T14:31:00Z' // 15 seconds timeout
});
```

---

## 5. Driver Accepts Ride

**Event:** `ride:accept`  
**Sent by:** Driver  
**Sent to:** Server

**Payload:**
```typescript
{
  rideId: string;
}
```

**Example:**
```typescript
socket.emit('ride:accept', {
  rideId: 'ride-uuid'
});
```

**Server Process:**
1. Update ride status to `ACCEPTED`
2. Assign driver to ride
3. Join driver to `ride:{rideId}` room
4. Notify rider

**Server to Rider:**
```typescript
socket.to(`ride:${rideId}`).emit('driver:assigned', {
  rideId: 'ride-uuid',
  status: 'ACCEPTED',
  driver: {
    id: 'driver-uuid',
    name: 'Jane Driver',
    photoUrl: 'https://...',
    phone: '+1234567890',
    rating: 4.8,
    vehicle: {
      make: 'Toyota',
      model: 'Camry',
      color: 'Black',
      licensePlate: 'ABC1234'
    },
    currentLat: 40.7100,
    currentLng: -74.0050
  },
  estimatedArrival: 5 // minutes
});
```

---

## 6. Driver Rejects Ride

**Event:** `ride:reject`  
**Sent by:** Driver  
**Sent to:** Server

**Payload:**
```typescript
{
  rideId: string;
}
```

**Example:**
```typescript
socket.emit('ride:reject', {
  rideId: 'ride-uuid'
});
```

**Server Process:**
1. Find next available driver
2. Send request to next driver
3. If no more drivers, notify rider

**Server to Rider (if no drivers found):**
```typescript
socket.to(`user:${userId}`).emit('ride:no_driver', {
  rideId: 'ride-uuid',
  message: 'No drivers available nearby. Expanding search...'
});
```

---

## 7. Ride Cancellation

**Event:** `ride:cancel`  
**Sent by:** Rider or Driver  
**Sent to:** Server

**Payload:**
```typescript
{
  rideId: string;
  reason: 'RIDER_CANCELLED' | 'DRIVER_CANCELLED' | 'OTHER';
}
```

**Example:**
```typescript
socket.emit('ride:cancel', {
  rideId: 'ride-uuid',
  reason: 'RIDER_CANCELLED'
});
```

**Server Process:**
1. Update ride status to `CANCELLED`
2. Notify other party (driver or rider)

**Server to Other Party:**
```typescript
socket.to(`ride:${rideId}`).emit('ride:cancelled', {
  rideId: 'ride-uuid',
  cancelledBy: 'rider', // or 'driver'
  reason: 'RIDER_CANCELLED',
  message: 'The ride has been cancelled',
  timestamp: '2026-06-03T14:35:00Z'
});
```

---

## 8. Driver Arrived at Pickup

**Event:** `ride:arrived`  
**Sent by:** Driver  
**Sent to:** Server

**Payload:**
```typescript
{
  rideId: string;
}
```

**Example:**
```typescript
socket.emit('ride:arrived', {
  rideId: 'ride-uuid'
});
```

**Server Process:**
1. Update ride status to `ARRIVED`
2. Notify rider

**Server to Rider:**
```typescript
socket.to(`ride:${rideId}`).emit('driver:arrived', {
  rideId: 'ride-uuid',
  status: 'ARRIVED',
  message: 'Your driver has arrived',
  timestamp: '2026-06-03T14:40:00Z'
});
```

---

## 9. Start Trip

**Event:** `ride:start`  
**Sent by:** Driver  
**Sent to:** Server

**Payload:**
```typescript
{
  rideId: string;
}
```

**Example:**
```typescript
socket.emit('ride:start', {
  rideId: 'ride-uuid'
});
```

**Server Process:**
1. Update ride status to `IN_PROGRESS`
2. Set `startedAt` timestamp
3. Notify rider

**Server to Rider:**
```typescript
socket.to(`ride:${rideId}`).emit('ride:started', {
  rideId: 'ride-uuid',
  status: 'IN_PROGRESS',
  startedAt: '2026-06-03T14:45:00Z'
});
```

---

## 10. Complete Trip

**Event:** `ride:complete`  
**Sent by:** Driver  
**Sent to:** Server

**Payload:**
```typescript
{
  rideId: string;
  actualDistance: number; // km
  actualDuration: number; // minutes
}
```

**Example:**
```typescript
socket.emit('ride:complete', {
  rideId: 'ride-uuid',
  actualDistance: 9.2,
  actualDuration: 18
});
```

**Server Process:**
1. Update ride status to `COMPLETED`
2. Calculate final price
3. Process payment (mock in MVP)
4. Notify rider

**Server to Rider:**
```typescript
socket.to(`ride:${rideId}`).emit('ride:completed', {
  rideId: 'ride-uuid',
  status: 'COMPLETED',
  completedAt: '2026-06-03T15:03:00Z',
  actualDistance: 9.2,
  actualDuration: 18,
  finalPrice: 20.75,
  payment: {
    amount: 20.75,
    method: 'CARD',
    status: 'COMPLETED'
  }
});
```

**Server to Driver:**
```typescript
socket.to(`driver:${driverId}`).emit('ride:completed', {
  rideId: 'ride-uuid',
  status: 'COMPLETED',
  earnings: 18.64, // After platform fee
  totalEarnings: 3519.14 // Updated total
});
```

---

## 11. Ride Status Update (Generic)

**Event:** `ride:status`  
**Sent by:** Server  
**Sent to:** Rider and Driver

**Payload:**
```typescript
{
  rideId: string;
  status: 'REQUESTED' | 'ACCEPTED' | 'DRIVER_ARRIVING' | 'ARRIVED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  timestamp: string;
  metadata?: any; // Additional context
}
```

**Example:**
```typescript
socket.to(`ride:${rideId}`).emit('ride:status', {
  rideId: 'ride-uuid',
  status: 'IN_PROGRESS',
  timestamp: '2026-06-03T14:45:00Z'
});
```

---

## 12. Error Event

**Event:** `error`  
**Sent by:** Server  
**Sent to:** Client

**Payload:**
```typescript
{
  code: string;      // Error code (e.g., 'RIDE_NOT_FOUND')
  message: string;   // Human-readable error message
  details?: any;     // Additional error details
}
```

**Example:**
```typescript
socket.emit('error', {
  code: 'RIDE_NOT_FOUND',
  message: 'The requested ride does not exist',
  details: { rideId: 'invalid-uuid' }
});
```

---

## Admin Panel Events

### Admin Connects

When admin panel connects, join `admin` room to receive all platform updates.

### Real-time Updates to Admin

**Event:** `admin:ride:created`
```typescript
{
  ride: { /* ride object */ }
}
```

**Event:** `admin:ride:updated`
```typescript
{
  ride: { /* updated ride object */ }
}
```

**Event:** `admin:driver:online`
```typescript
{
  driverId: string;
  name: string;
  lat: number;
  lng: number;
}
```

**Event:** `admin:driver:offline`
```typescript
{
  driverId: string;
  name: string;
}
```

---

## Connection Lifecycle

### Client Connection Example

```typescript
import { io, Socket } from 'socket.io-client';

let socket: Socket;

const connectSocket = (token: string) => {
  socket = io('http://localhost:3000', {
    auth: { token: `Bearer ${token}` },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionAttempts: 5
  });

  socket.on('connect', () => {
    console.log('Connected to server', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('Disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.error('Connection error:', error.message);
  });

  socket.on('error', (error) => {
    console.error('Socket error:', error);
  });

  return socket;
};

const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
  }
};
```

### Server-side Connection Handling

```typescript
import { Server } from 'socket.io';

io.use((socket, next) => {
  // Authenticate user
  const token = socket.handshake.auth.token;
  
  try {
    const decoded = verifyJWT(token);
    socket.data.user = decoded; // Attach user info to socket
    next();
  } catch (error) {
    next(new Error('Authentication failed'));
  }
});

io.on('connection', (socket) => {
  const user = socket.data.user;
  console.log(`User connected: ${user.id}`);

  // Join user-specific room
  socket.join(`user:${user.id}`);

  // Handle driver-specific connection
  if (user.role === 'DRIVER') {
    socket.join(`driver:${user.driverId}`);
  }

  // Handle events
  socket.on('driver:online', handleDriverOnline);
  socket.on('ride:request', handleRideRequest);
  // ... more event handlers

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${user.id}`);
    // Clean up: set driver offline if applicable
  });
});
```

---

## Event Flow Examples

### Complete Ride Flow

```
1. Rider requests ride
   Rider → Server: ride:request
   
2. Server finds driver and sends request
   Server → Driver: ride:request
   
3. Driver accepts
   Driver → Server: ride:accept
   Server → Rider: driver:assigned
   
4. Driver updates location (every 5s)
   Driver → Server: driver:location
   Server → Rider: driver:location
   
5. Driver arrives at pickup
   Driver → Server: ride:arrived
   Server → Rider: driver:arrived
   
6. Driver starts trip
   Driver → Server: ride:start
   Server → Rider: ride:started
   
7. Trip in progress (location updates continue)
   
8. Driver completes trip
   Driver → Server: ride:complete
   Server → Rider: ride:completed
   Server → Driver: ride:completed
```

---

## Error Handling

### Common Error Scenarios

1. **Connection Lost During Ride**
   - Client: Attempt reconnection
   - Server: Maintain ride state
   - On reconnect: Emit current ride status

2. **Driver Doesn't Respond**
   - Server: 15-second timeout
   - Server: Move to next driver
   - Rider: Emit `ride:searching_next_driver`

3. **Location Update Fails**
   - Client: Retry after 2 seconds
   - Client: Show warning if no GPS

4. **Concurrent Ride Requests**
   - Server: Check if user has active ride
   - Server: Reject new request if active ride exists

---

## Best Practices

### Client-side

1. **Reconnection Logic**: Implement automatic reconnection
2. **Offline Handling**: Queue events when offline, send when reconnected
3. **Error Handling**: Always listen for `error` events
4. **Cleanup**: Disconnect socket on app backgrounding/logout
5. **Throttling**: Limit location update frequency (every 5s)

### Server-side

1. **Authentication**: Always verify JWT on connection
2. **Room Management**: Clean up rooms on disconnect
3. **Rate Limiting**: Prevent event spam
4. **Error Logging**: Log all errors for debugging
5. **Acknowledgments**: Use callbacks for critical events

---

This WebSocket contract ensures reliable, real-time communication between riders, drivers, and the platform.
