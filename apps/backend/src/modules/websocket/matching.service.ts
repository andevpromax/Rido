import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { calculateDistance } from '../../common/utils/location.utils';

@Injectable()
export class MatchingService {
  constructor(private prisma: PrismaService) {}

  async findNearbyDrivers(
    pickupLat: number,
    pickupLng: number,
    radiusKm: number = 10,
  ): Promise<string[]> {
    // Get all online drivers
    const onlineDrivers = await this.prisma.driver.findMany({
      where: {
        isOnline: true,
        status: 'ONLINE',
        currentLat: { not: null },
        currentLng: { not: null },
      },
      select: {
        id: true,
        currentLat: true,
        currentLng: true,
      },
    });

    // Calculate distance for each driver and filter by radius
    const driversWithDistance = onlineDrivers
      .map((driver) => ({
        id: driver.id,
        distance: calculateDistance(
          pickupLat,
          pickupLng,
          driver.currentLat!,
          driver.currentLng!,
        ),
      }))
      .filter((driver) => driver.distance <= radiusKm)
      .sort((a, b) => a.distance - b.distance); // Sort by closest first

    return driversWithDistance.map((d) => d.id);
  }

  async findBestDriver(
    pickupLat: number,
    pickupLng: number,
  ): Promise<string | null> {
    const nearbyDrivers = await this.findNearbyDrivers(pickupLat, pickupLng);
    
    if (nearbyDrivers.length === 0) {
      return null;
    }

    // For now, return the closest driver
    // In a real app, you might consider rating, acceptance rate, etc.
    return nearbyDrivers[0];
  }

  async getDriversInRadius(
    lat: number,
    lng: number,
    radiusKm: number,
  ): Promise<Array<{ id: string; distance: number; lat: number; lng: number }>> {
    const onlineDrivers = await this.prisma.driver.findMany({
      where: {
        isOnline: true,
        status: 'ONLINE',
        currentLat: { not: null },
        currentLng: { not: null },
      },
      select: {
        id: true,
        currentLat: true,
        currentLng: true,
      },
    });

    return onlineDrivers
      .map((driver) => {
        const distance = calculateDistance(
          lat,
          lng,
          driver.currentLat!,
          driver.currentLng!,
        );

        return {
          id: driver.id,
          distance,
          lat: driver.currentLat!,
          lng: driver.currentLng!,
        };
      })
      .filter((driver) => driver.distance <= radiusKm)
      .sort((a, b) => a.distance - b.distance);
  }
}
