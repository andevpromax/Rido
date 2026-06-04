import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class RatingsService {
  constructor(private prisma: PrismaService) {}

  async createRating(
    rideId: string,
    userId: string,
    driverId: string,
    rating: number,
    comment?: string,
  ) {
    const ratingRecord = await this.prisma.rating.create({
      data: {
        rideId,
        userId,
        driverId,
        rating,
        comment,
      },
    });

    // Update driver's average rating
    const ratings = await this.prisma.rating.findMany({
      where: { driverId },
    });

    const averageRating =
      ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;

    await this.prisma.driver.update({
      where: { id: driverId },
      data: { averageRating },
    });

    return ratingRecord;
  }
}
