import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RideType } from '@prisma/client';
import { calculateDistance, estimateDuration } from '../../common/utils/location.utils';
import { EstimatePriceDto } from './dto/pricing.dto';

@Injectable()
export class PricingService {
  constructor(private prisma: PrismaService) {}

  async estimatePrice(estimateDto: EstimatePriceDto) {
    const { pickupLat, pickupLng, destinationLat, destinationLng, rideType } = estimateDto;

    // Calculate distance between pickup and destination
    const distance = calculateDistance(pickupLat, pickupLng, destinationLat, destinationLng);
    
    // Estimate duration based on distance
    const duration = estimateDuration(distance);

    // Get pricing rule for ride type
    const pricingRule = await this.prisma.pricingRule.findFirst({
      where: {
        rideType,
        isActive: true,
      },
    });

    if (!pricingRule) {
      throw new NotFoundException(`Pricing rule not found for ${rideType}`);
    }

    // Calculate price components
    const distanceFare = distance * pricingRule.perKmRate;
    const durationFare = duration * pricingRule.perMinuteRate;
    const subtotal =
      pricingRule.baseFare +
      distanceFare +
      durationFare +
      pricingRule.bookingFee;

    const total = Math.max(subtotal, pricingRule.minimumFare);

    return {
      estimatedDistance: distance,
      estimatedDuration: duration,
      estimatedPrice: parseFloat(total.toFixed(2)),
      rideType,
      breakdown: {
        baseFare: pricingRule.baseFare,
        distanceFare: parseFloat(distanceFare.toFixed(2)),
        durationFare: parseFloat(durationFare.toFixed(2)),
        bookingFee: pricingRule.bookingFee,
        surgeFare: 0,
        total: parseFloat(total.toFixed(2)),
      },
    };
  }

  async calculatePrice(
    distance: number,
    duration: number,
    rideType: RideType,
  ) {
    const pricingRule = await this.prisma.pricingRule.findFirst({
      where: {
        rideType,
        isActive: true,
      },
    });

    if (!pricingRule) {
      throw new Error('Pricing rule not found');
    }

    const distanceFare = distance * pricingRule.perKmRate;
    const durationFare = duration * pricingRule.perMinuteRate;
    const total =
      pricingRule.baseFare +
      distanceFare +
      durationFare +
      pricingRule.bookingFee;

    const finalPrice = Math.max(total, pricingRule.minimumFare);

    return {
      baseFare: pricingRule.baseFare,
      distanceFare,
      durationFare,
      bookingFee: pricingRule.bookingFee,
      total: finalPrice,
      estimatedDistance: distance,
      estimatedDuration: duration,
    };
  }

  async getAllPricingRules() {
    return this.prisma.pricingRule.findMany({
      where: { isActive: true },
      orderBy: { rideType: 'asc' },
    });
  }
}
