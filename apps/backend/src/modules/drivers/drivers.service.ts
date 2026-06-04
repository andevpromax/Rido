import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RideStatus } from '@prisma/client';
import {
  UpdateDriverProfileDto,
  UpdateVehicleDto,
  AcceptRideDto,
  RejectRideDto,
  UpdateRideStatusDto,
} from './dto/driver.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';

@Injectable()
export class DriversService {
  constructor(private prisma: PrismaService) {}

  async getProfile(driverId: string) {
    return this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { vehicle: true },
    });
  }

  async updateProfile(driverId: string, updateDto: UpdateDriverProfileDto) {
    return this.prisma.driver.update({
      where: { id: driverId },
      data: updateDto,
    });
  }

  async updateVehicle(driverId: string, updateDto: UpdateVehicleDto) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: { vehicle: true },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    if (!driver.vehicle) {
      throw new BadRequestException('No vehicle associated with this driver');
    }

    return this.prisma.vehicle.update({
      where: { id: driver.vehicle.id },
      data: updateDto,
    });
  }

  async updateStatus(driverId: string, isOnline: boolean) {
    return this.prisma.driver.update({
      where: { id: driverId },
      data: {
        isOnline,
        status: isOnline ? 'ONLINE' : 'OFFLINE',
      },
    });
  }

  async updateLocation(driverId: string, lat: number, lng: number) {
    return this.prisma.driver.update({
      where: { id: driverId },
      data: {
        currentLat: lat,
        currentLng: lng,
        lastLocationAt: new Date(),
      },
    });
  }

  async acceptRide(driverId: string, acceptDto: AcceptRideDto) {
    const { rideId } = acceptDto;

    // Check if ride exists and is available
    const ride = await this.prisma.ride.findUnique({
      where: { id: rideId },
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    if (ride.status !== RideStatus.REQUESTED) {
      throw new BadRequestException('Ride is no longer available');
    }

    if (ride.driverId && ride.driverId !== driverId) {
      throw new BadRequestException('Ride already assigned to another driver');
    }

    // Update ride with driver
    const updatedRide = await this.prisma.ride.update({
      where: { id: rideId },
      data: {
        driverId,
        status: RideStatus.ACCEPTED,
        acceptedAt: new Date(),
      },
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
          include: { vehicle: true },
        },
      },
    });

    return updatedRide;
  }

  async rejectRide(driverId: string, rejectDto: RejectRideDto) {
    const { rideId, reason } = rejectDto;

    // Check if ride exists
    const ride = await this.prisma.ride.findUnique({
      where: { id: rideId },
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    // Log rejection (you could store this in a separate table for analytics)
    console.log(`Driver ${driverId} rejected ride ${rideId}. Reason: ${reason || 'Not provided'}`);

    // In a real app, you would notify the matching service to find another driver
    return {
      success: true,
      message: 'Ride rejected successfully',
    };
  }

  async updateRideStatus(driverId: string, rideId: string, updateDto: UpdateRideStatusDto) {
    const ride = await this.prisma.ride.findUnique({
      where: { id: rideId },
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    if (ride.driverId !== driverId) {
      throw new BadRequestException('You are not assigned to this ride');
    }

    const updateData: any = {
      status: updateDto.status,
    };

    // Set timestamps based on status
    switch (updateDto.status) {
      case 'DRIVER_ARRIVING':
        updateData.acceptedAt = updateData.acceptedAt || new Date();
        break;
      case 'ARRIVED':
        // No specific timestamp for arrived status in schema
        break;
      case 'IN_PROGRESS':
        updateData.startedAt = new Date();
        break;
      case 'COMPLETED':
        updateData.completedAt = new Date();
        if (updateDto.finalDistance) updateData.finalDistance = updateDto.finalDistance;
        if (updateDto.finalDuration) updateData.finalDuration = updateDto.finalDuration;
        if (updateDto.finalPrice) updateData.finalPrice = updateDto.finalPrice;
        break;
    }

    const updatedRide = await this.prisma.ride.update({
      where: { id: rideId },
      data: updateData,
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
          include: { vehicle: true },
        },
      },
    });

    return updatedRide;
  }

  async getActiveRide(driverId: string) {
    const activeRide = await this.prisma.ride.findFirst({
      where: {
        driverId,
        status: {
          in: [
            RideStatus.ACCEPTED,
            RideStatus.DRIVER_ARRIVING,
            RideStatus.ARRIVED,
            RideStatus.IN_PROGRESS,
          ],
        },
      },
      include: {
        rider: {
          select: {
            id: true,
            name: true,
            phone: true,
            photoUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return activeRide;
  }

  async getRideHistory(driverId: string, page: number = 1, limit: number = 20) {
    const rides = await this.prisma.ride.findMany({
      where: { driverId },
      include: {
        rider: {
          select: {
            id: true,
            name: true,
            phone: true,
            photoUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const total = await this.prisma.ride.count({ where: { driverId } });

    // Calculate earnings
    const completedRides = await this.prisma.ride.findMany({
      where: {
        driverId,
        status: RideStatus.COMPLETED,
      },
      select: {
        finalPrice: true,
        estimatedPrice: true,
      },
    });

    const totalEarnings = completedRides.reduce((sum, ride) => {
      return sum + (ride.finalPrice || ride.estimatedPrice || 0);
    }, 0);

    return {
      rides,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      earnings: {
        total: totalEarnings,
        completedRides: completedRides.length,
      },
    };
  }

  async getEarnings(driverId: string, startDate?: Date, endDate?: Date) {
    const where: any = {
      driverId,
      status: RideStatus.COMPLETED,
    };

    if (startDate || endDate) {
      where.completedAt = {};
      if (startDate) where.completedAt.gte = startDate;
      if (endDate) where.completedAt.lte = endDate;
    }

    const rides = await this.prisma.ride.findMany({
      where,
      select: {
        id: true,
        finalPrice: true,
        estimatedPrice: true,
        completedAt: true,
      },
      orderBy: { completedAt: 'desc' },
    });

    const totalEarnings = rides.reduce((sum, ride) => {
      return sum + (ride.finalPrice || ride.estimatedPrice || 0);
    }, 0);

    return {
      totalEarnings,
      ridesCount: rides.length,
      rides,
    };
  }

  async uploadDocument(driverId: string, file: Express.Multer.File, uploadDto: UploadDocumentDto) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    // Check if driver exists
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    // Delete existing document of the same type
    await this.prisma.driverDocument.deleteMany({
      where: {
        driverId,
        type: uploadDto.type,
      },
    });

    // Create document record
    const document = await this.prisma.driverDocument.create({
      data: {
        driverId,
        type: uploadDto.type,
        fileUrl: `/uploads/documents/${file.filename}`,
        fileName: file.originalname,
        status: 'PENDING',
        expiryDate: uploadDto.expiryDate ? new Date(uploadDto.expiryDate) : null,
      },
    });

    return {
      success: true,
      document,
    };
  }

  async getDocuments(driverId: string) {
    const documents = await this.prisma.driverDocument.findMany({
      where: { driverId },
      orderBy: { createdAt: 'desc' },
    });

    return { documents };
  }

  async getDocument(driverId: string, documentId: string) {
    const document = await this.prisma.driverDocument.findFirst({
      where: {
        id: documentId,
        driverId,
      },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    return document;
  }

  async getOnboardingStatus(driverId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: {
        vehicle: true,
        documents: true,
      },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    // Required documents
    const requiredDocuments = [
      'DRIVERS_LICENSE',
      'VEHICLE_REGISTRATION',
      'INSURANCE',
      'VEHICLE_PHOTO_FRONT',
      'PROFILE_PHOTO',
    ];

    // Check which documents are uploaded
    const uploadedDocs = driver.documents.map((doc) => doc.type);
    const missingDocs = requiredDocuments.filter((type) => !uploadedDocs.includes(type as any));

    // Check documents status
    const pendingDocs = driver.documents.filter((doc) => doc.status === 'PENDING');
    const approvedDocs = driver.documents.filter((doc) => doc.status === 'APPROVED');
    const rejectedDocs = driver.documents.filter((doc) => doc.status === 'REJECTED');

    // Determine overall status
    let onboardingStatus = 'INCOMPLETE';
    if (missingDocs.length === 0) {
      if (pendingDocs.length > 0) {
        onboardingStatus = 'PENDING_REVIEW';
      } else if (rejectedDocs.length > 0) {
        onboardingStatus = 'REJECTED';
      } else if (approvedDocs.length === requiredDocuments.length) {
        onboardingStatus = 'APPROVED';
      }
    }

    return {
      status: onboardingStatus,
      driver: {
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
      },
      vehicle: driver.vehicle ? {
        make: driver.vehicle.make,
        model: driver.vehicle.model,
        year: driver.vehicle.year,
        licensePlate: driver.vehicle.licensePlate,
      } : null,
      documents: {
        total: driver.documents.length,
        required: requiredDocuments.length,
        uploaded: uploadedDocs,
        missing: missingDocs,
        pending: pendingDocs.length,
        approved: approvedDocs.length,
        rejected: rejectedDocs.length,
      },
      allDocuments: driver.documents,
    };
  }
}
