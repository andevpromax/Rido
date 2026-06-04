import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { MatchingService } from './matching.service';
import { RideStatus } from '@prisma/client';

@WebSocketGateway({
  cors: {
    origin: '*', // Configure for production
  },
})
@Injectable()
export class RideWebSocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Map to track user/driver connections
  private userConnections = new Map<string, string>(); // userId -> socketId
  private driverConnections = new Map<string, string>(); // driverId -> socketId
  private socketUsers = new Map<string, { userId: string; role: string }>(); // socketId -> user info

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
    private matchingService: MatchingService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      // Extract token from handshake
      const token = client.handshake.auth?.token || client.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        client.disconnect();
        return;
      }

      // Verify JWT token
      const payload = await this.jwtService.verifyAsync(token);
      const userId = payload.userId;
      const role = payload.role || 'RIDER';

      // Store connection mapping
      this.socketUsers.set(client.id, { userId, role });

      if (role === 'DRIVER') {
        this.driverConnections.set(userId, client.id);
        console.log(`Driver ${userId} connected: ${client.id}`);
      } else {
        this.userConnections.set(userId, client.id);
        console.log(`User ${userId} connected: ${client.id}`);
      }

      client.emit('connected', { userId, role });
    } catch (error) {
      console.error('WebSocket connection error:', error);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userInfo = this.socketUsers.get(client.id);
    
    if (userInfo) {
      if (userInfo.role === 'DRIVER') {
        this.driverConnections.delete(userInfo.userId);
        console.log(`Driver ${userInfo.userId} disconnected`);
      } else {
        this.userConnections.delete(userInfo.userId);
        console.log(`User ${userInfo.userId} disconnected`);
      }
      this.socketUsers.delete(client.id);
    }
  }

  @SubscribeMessage('driver:online')
  async handleDriverOnline(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { lat: number; lng: number },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    
    if (!userInfo || userInfo.role !== 'DRIVER') {
      return { error: 'Unauthorized' };
    }

    // Update driver location and status
    await this.prisma.driver.update({
      where: { id: userInfo.userId },
      data: {
        isOnline: true,
        status: 'ONLINE',
        currentLat: data.lat,
        currentLng: data.lng,
        lastLocationAt: new Date(),
      },
    });

    return { success: true, message: 'Driver is now online' };
  }

  @SubscribeMessage('driver:offline')
  async handleDriverOffline(@ConnectedSocket() client: Socket) {
    const userInfo = this.socketUsers.get(client.id);
    
    if (!userInfo || userInfo.role !== 'DRIVER') {
      return { error: 'Unauthorized' };
    }

    await this.prisma.driver.update({
      where: { id: userInfo.userId },
      data: {
        isOnline: false,
        status: 'OFFLINE',
      },
    });

    return { success: true, message: 'Driver is now offline' };
  }

  @SubscribeMessage('driver:location')
  async handleDriverLocation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { lat: number; lng: number },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    
    if (!userInfo || userInfo.role !== 'DRIVER') {
      return { error: 'Unauthorized' };
    }

    // Update driver location
    await this.prisma.driver.update({
      where: { id: userInfo.userId },
      data: {
        currentLat: data.lat,
        currentLng: data.lng,
        lastLocationAt: new Date(),
      },
    });

    // Notify riders tracking this driver's location
    const activeRides = await this.prisma.ride.findMany({
      where: {
        driverId: userInfo.userId,
        status: {
          in: [RideStatus.ACCEPTED, RideStatus.DRIVER_ARRIVING, RideStatus.ARRIVED, RideStatus.IN_PROGRESS],
        },
      },
    });

    for (const ride of activeRides) {
      const riderSocketId = this.userConnections.get(ride.riderId);
      if (riderSocketId) {
        this.server.to(riderSocketId).emit('driver:location', {
          rideId: ride.id,
          location: { lat: data.lat, lng: data.lng },
        });
      }
    }

    return { success: true };
  }

  @SubscribeMessage('ride:request')
  async handleRideRequest(
    @ConnectedSocket() client: Socket,
    @MessageBody() rideData: {
      pickupLat: number;
      pickupLng: number;
      destinationLat: number;
      destinationLng: number;
      rideType: string;
    },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    
    if (!userInfo || userInfo.role === 'DRIVER') {
      return { error: 'Unauthorized' };
    }

    console.log(`Ride request from user ${userInfo.userId}`);

    // Find nearby drivers
    const nearbyDrivers = await this.matchingService.findNearbyDrivers(
      rideData.pickupLat,
      rideData.pickupLng,
      10, // 10 km radius
    );

    if (nearbyDrivers.length === 0) {
      client.emit('ride:no_drivers', { message: 'No drivers available nearby' });
      return { success: false, message: 'No drivers available' };
    }

    // This would be called from the actual ride creation endpoint
    // For now, we just return success
    return {
      success: true,
      driversFound: nearbyDrivers.length,
      message: 'Matching drivers...',
    };
  }

  // Called by backend when ride is created
  async notifyDriversAboutRide(rideId: string, nearbyDriverIds: string[]) {
    const ride = await this.prisma.ride.findUnique({
      where: { id: rideId },
      include: {
        rider: {
          select: { id: true, name: true, phone: true, photoUrl: true },
        },
      },
    });

    if (!ride) return;

    // Notify drivers one by one (in order of proximity)
    for (const driverId of nearbyDriverIds) {
      const driverSocketId = this.driverConnections.get(driverId);
      
      if (driverSocketId) {
        this.server.to(driverSocketId).emit('ride:request', {
          ride,
          expiresAt: new Date(Date.now() + 30000), // 30 seconds
        });

        // Wait for response or timeout
        // In a real implementation, you'd set up a timeout mechanism
        break; // For now, only notify first driver
      }
    }
  }

  @SubscribeMessage('ride:accept')
  async handleRideAccept(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { rideId: string },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    
    if (!userInfo || userInfo.role !== 'DRIVER') {
      return { error: 'Unauthorized' };
    }

    // Update ride in database
    const ride = await this.prisma.ride.update({
      where: { id: data.rideId },
      data: {
        driverId: userInfo.userId,
        status: RideStatus.ACCEPTED,
        acceptedAt: new Date(),
      },
      include: {
        driver: {
          include: { vehicle: true },
        },
        rider: true,
      },
    });

    // Notify rider that driver accepted
    const riderSocketId = this.userConnections.get(ride.riderId);
    if (riderSocketId) {
      this.server.to(riderSocketId).emit('ride:accepted', {
        ride,
        driver: ride.driver,
      });
    }

    return { success: true, ride };
  }

  @SubscribeMessage('ride:reject')
  async handleRideReject(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { rideId: string; reason?: string },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    
    if (!userInfo || userInfo.role !== 'DRIVER') {
      return { error: 'Unauthorized' };
    }

    console.log(`Driver ${userInfo.userId} rejected ride ${data.rideId}`);

    // TODO: Notify next driver in queue
    return { success: true };
  }

  @SubscribeMessage('ride:status')
  async handleRideStatusUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { rideId: string; status: RideStatus },
  ) {
    const userInfo = this.socketUsers.get(client.id);
    
    if (!userInfo || userInfo.role !== 'DRIVER') {
      return { error: 'Unauthorized' };
    }

    const ride = await this.prisma.ride.findUnique({
      where: { id: data.rideId },
    });

    if (!ride || ride.driverId !== userInfo.userId) {
      return { error: 'Unauthorized or ride not found' };
    }

    // Update ride status
    const updatedRide = await this.prisma.ride.update({
      where: { id: data.rideId },
      data: { status: data.status },
      include: {
        driver: {
          include: { vehicle: true },
        },
      },
    });

    // Notify rider about status change
    const riderSocketId = this.userConnections.get(ride.riderId);
    if (riderSocketId) {
      this.server.to(riderSocketId).emit('ride:status', {
        rideId: data.rideId,
        status: data.status,
        ride: updatedRide,
      });
    }

    return { success: true, ride: updatedRide };
  }

  // Helper method to get driver socket
  getDriverSocket(driverId: string): string | undefined {
    return this.driverConnections.get(driverId);
  }

  // Helper method to get user socket
  getUserSocket(userId: string): string | undefined {
    return this.userConnections.get(userId);
  }
}
