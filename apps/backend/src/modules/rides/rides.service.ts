import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PricingService } from '../pricing/pricing.service';
import { MatchingService } from '../websocket/matching.service';
import { RideWebSocketGateway } from '../websocket/websocket.gateway';
import { CreateRideDto, CancelRideDto } from './dto/ride.dto';
import { RideStatus } from '@prisma/client';
import { calculateDistance, estimateDuration } from '../../common/utils/location.utils';

@Injectable()
export class RidesService {
  constructor(
    private prisma: PrismaService,
    private pricingService: PricingService,
    private matchingService: MatchingService,
    private websocketGateway: RideWebSocketGateway,
  ) {}

  async createRide(userId: string, createRideDto: CreateRideDto) {
    const {
      pickupAddress,
      pickupLat,
      pickupLng,
      destinationAddress,
      destinationLat,
      destinationLng,
      rideType,
    } = createRideDto;

    // Calculate distance and duration
    const distance = calculateDistance(pickupLat, pickupLng, destinationLat, destinationLng);
    const duration = estimateDuration(distance);

    // Get price estimate
    const priceEstimate = await this.pricingService.estimatePrice({
      pickupLat,
      pickupLng,
      destinationLat,
      destinationLng,
      rideType,
    });

    // Create ride
    const ride = await this.prisma.ride.create({
      data: {
        riderId: userId,
        rideType,
        status: RideStatus.REQUESTED,
        pickupAddress,
        pickupLat,
        pickupLng,
        destinationAddress,
        destinationLat,
        destinationLng,
        estimatedDistance: distance,
        estimatedDuration: duration,
        estimatedPrice: priceEstimate.estimatedPrice,
        baseFare: priceEstimate.breakdown.baseFare,
        distanceFare: priceEstimate.breakdown.distanceFare,
        durationFare: priceEstimate.breakdown.durationFare,
      },
      include: {
        rider: true,
      },
    });

    // Find nearby drivers and notify them
    const nearbyDrivers = await this.matchingService.findNearbyDrivers(
      pickupLat,
      pickupLng,
      10, // 10 km radius
    );

    if (nearbyDrivers.length > 0) {
      // Notify drivers via WebSocket
      await this.websocketGateway.notifyDriversAboutRide(ride.id, nearbyDrivers);
    }

    return ride;
  }

  async getRideById(rideId: string) {
    const ride = await this.prisma.ride.findUnique({
      where: { id: rideId },
      include: {
        rider: {
          select: {
            id: true,
            name: true,
            phone: true,
            photoUrl: true,
          },
        },
        driver: {
          include: { 
            vehicle: true,
          },
        },
      },
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    return ride;
  }

  async getRideHistory(userId: string, page: number = 1, limit: number = 20, status?: RideStatus) {
    const where: any = { riderId: userId };
    if (status) {
      where.status = status;
    }

    const rides = await this.prisma.ride.findMany({
      where,
      include: {
        driver: {
          include: { vehicle: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const total = await this.prisma.ride.count({ where });

    return {
      rides,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async cancelRide(rideId: string, userId: string, cancelDto: CancelRideDto) {
    const ride = await this.prisma.ride.findUnique({
      where: { id: rideId },
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    if (ride.riderId !== userId) {
      throw new BadRequestException('You can only cancel your own rides');
    }

    // Check if ride can be cancelled
    if (ride.status === RideStatus.COMPLETED || ride.status === RideStatus.CANCELLED) {
      throw new BadRequestException('Cannot cancel a completed or already cancelled ride');
    }

    // Update ride status
    const updatedRide = await this.prisma.ride.update({
      where: { id: rideId },
      data: {
        status: RideStatus.CANCELLED,
        cancelledAt: new Date(),
        cancellationReason: cancelDto.reason || 'RIDER_CANCELLED',
        cancelledBy: userId,
      },
      include: {
        rider: true,
        driver: {
          include: { vehicle: true },
        },
      },
    });

    return updatedRide;
  }

  async getActiveRide(userId: string) {
    const activeRide = await this.prisma.ride.findFirst({
      where: {
        riderId: userId,
        status: {
          in: [
            RideStatus.REQUESTED,
            RideStatus.ACCEPTED,
            RideStatus.DRIVER_ARRIVING,
            RideStatus.ARRIVED,
            RideStatus.IN_PROGRESS,
          ],
        },
      },
      include: {
        driver: {
          include: { vehicle: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return activeRide;
  }
}
