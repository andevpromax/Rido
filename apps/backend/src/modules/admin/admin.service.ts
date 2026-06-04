import { Injectable, UnauthorizedException, NotFoundException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { UpdateDriverStatusDto } from './dto/update-driver-status.dto';
import { CreatePricingRuleDto, UpdatePricingRuleDto } from './dto/pricing-rule.dto';
import { VerifyDocumentDto } from '../drivers/dto/verify-document.dto';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async login(loginDto: LoginDto) {
    const admin = await this.prisma.admin.findUnique({
      where: { email: loginDto.email },
    });

    if (!admin) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // For demo purposes, check plain password
    const isPasswordValid = loginDto.password === 'admin123';
    
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: admin.id, email: admin.email, role: 'ADMIN' };
    const token = this.jwtService.sign(payload);

    return {
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
      },
      token,
    };
  }

  async getDashboardStats() {
    const [
      totalRides,
      activeRides,
      totalUsers,
      totalDrivers,
      onlineDrivers,
      todayRides,
      todayRevenue,
      avgRating,
    ] = await Promise.all([
      this.prisma.ride.count(),
      this.prisma.ride.count({
        where: {
          status: {
            in: ['REQUESTED', 'ACCEPTED', 'DRIVER_ARRIVING', 'ARRIVED', 'IN_PROGRESS'],
          },
        },
      }),
      this.prisma.user.count(),
      this.prisma.driver.count(),
      this.prisma.driver.count({
        where: { isOnline: true },
      }),
      this.prisma.ride.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),
      this.prisma.payment.aggregate({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
          status: 'COMPLETED',
        },
        _sum: {
          amount: true,
        },
      }),
      this.prisma.rating.aggregate({
        _avg: {
          rating: true,
        },
      }),
    ]);

    return {
      totalRides,
      activeRides,
      totalUsers,
      totalDrivers,
      onlineDrivers,
      todayRides,
      todayRevenue: todayRevenue._sum.amount || 0,
      avgRating: Number((avgRating._avg.rating || 0).toFixed(1)),
    };
  }

  async getUsers(page: number, limit: number, search?: string) {
    const skip = (page - 1) * limit;
    
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { email: { contains: search, mode: 'insensitive' as const } },
            { phone: { contains: search } },
          ],
        }
      : {};

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          createdAt: true,
          _count: {
            select: { ridesAsRider: true },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getDrivers(page: number, limit: number, status?: string, search?: string) {
    const skip = (page - 1) * limit;
    
    const where: any = {};
    
    if (status) {
      where.status = status;
    }
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' as const } },
        { email: { contains: search, mode: 'insensitive' as const } },
        { phone: { contains: search } },
      ];
    }

    const [drivers, total] = await Promise.all([
      this.prisma.driver.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          vehicle: true,
          _count: {
            select: { rides: true },
          },
        },
      }),
      this.prisma.driver.count({ where }),
    ]);

    return {
      data: drivers,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getDriverDetails(id: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id },
      include: {
        vehicle: true,
        documents: {
          orderBy: { createdAt: 'desc' },
        },
        rides: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            rider: {
              select: {
                name: true,
              },
            },
            payment: true,
          },
        },
        ratings: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            user: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return driver;
  }

  async updateDriverStatus(id: string, updateDriverStatusDto: UpdateDriverStatusDto) {
    const driver = await this.prisma.driver.findUnique({
      where: { id },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    const updatedDriver = await this.prisma.driver.update({
      where: { id },
      data: {
        status: updateDriverStatusDto.status,
      },
      include: {
        vehicle: true,
      },
    });

    // Create notification for driver
    await this.prisma.notification.create({
      data: {
        recipientId: id,
        recipientType: 'driver',
        title: 'Status Updated',
        body: `Your driver status has been updated to ${updateDriverStatusDto.status}`,
      },
    });

    return updatedDriver;
  }

  async getRides(
    page: number,
    limit: number,
    status?: string,
    startDate?: string,
    endDate?: string,
  ) {
    const skip = (page - 1) * limit;
    
    const where: any = {};
    
    if (status) {
      where.status = status;
    }
    
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        where.createdAt.lte = new Date(endDate);
      }
    }

    const [rides, total] = await Promise.all([
      this.prisma.ride.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          rider: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
          driver: {
            select: {
              id: true,
              name: true,
              phone: true,
              vehicle: {
                select: {
                  make: true,
                  model: true,
                  licensePlate: true,
                },
              },
            },
          },
          payment: true,
        },
      }),
      this.prisma.ride.count({ where }),
    ]);

    return {
      data: rides,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getRideDetails(id: string) {
    const ride = await this.prisma.ride.findUnique({
      where: { id },
      include: {
        rider: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
        driver: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            vehicle: true,
          },
        },
        locations: {
          orderBy: { timestamp: 'asc' },
        },
        payment: true,
        rating: {
          include: {
            user: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    return ride;
  }

  async getPricingRules() {
    return this.prisma.pricingRule.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPricingRule(createPricingRuleDto: CreatePricingRuleDto) {
    return this.prisma.pricingRule.create({
      data: {
        name: createPricingRuleDto.name,
        rideType: createPricingRuleDto.rideType,
        baseFare: createPricingRuleDto.baseFare,
        perKmRate: createPricingRuleDto.perKmRate,
        perMinuteRate: createPricingRuleDto.perMinuteRate,
        bookingFee: createPricingRuleDto.bookingFee,
        minimumFare: createPricingRuleDto.minimumFare,
        surgeMultiplier: createPricingRuleDto.surgeMultiplier || 1.0,
        isActive: createPricingRuleDto.isActive !== undefined ? createPricingRuleDto.isActive : true,
      },
    });
  }

  async updatePricingRule(id: string, updatePricingRuleDto: UpdatePricingRuleDto) {
    const pricingRule = await this.prisma.pricingRule.findUnique({
      where: { id },
    });

    if (!pricingRule) {
      throw new NotFoundException('Pricing rule not found');
    }

    return this.prisma.pricingRule.update({
      where: { id },
      data: updatePricingRuleDto,
    });
  }

  async getAnalytics(period: string) {
    const days = period === '30d' ? 30 : period === '7d' ? 7 : 1;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const [
      ridesOverTime,
      revenueOverTime,
      topDrivers,
      ridesByType,
      ridesByStatus,
    ] = await Promise.all([
      this.prisma.$queryRaw`
        SELECT 
          DATE(created_at) as date,
          COUNT(*)::int as count
        FROM rides
        WHERE created_at >= ${startDate}
        GROUP BY DATE(created_at)
        ORDER BY date ASC
      `,
      this.prisma.$queryRaw`
        SELECT 
          DATE(p.created_at) as date,
          SUM(p.amount) as revenue
        FROM payments p
        WHERE p.created_at >= ${startDate}
        AND p.status = 'COMPLETED'
        GROUP BY DATE(p.created_at)
        ORDER BY date ASC
      `,
      this.prisma.$queryRaw`
        SELECT 
          d.id,
          d.name,
          COUNT(r.id)::int as total_rides,
          COALESCE(SUM(p.amount), 0) as total_earnings,
          COALESCE(AVG(rt.rating), 0) as avg_rating
        FROM drivers d
        LEFT JOIN rides r ON r.driver_id = d.id
        LEFT JOIN payments p ON p.ride_id = r.id AND p.status = 'COMPLETED'
        LEFT JOIN ratings rt ON rt.driver_id = d.id
        WHERE r.created_at >= ${startDate} OR r.created_at IS NULL
        GROUP BY d.id, d.name
        HAVING COUNT(r.id) > 0
        ORDER BY total_rides DESC
        LIMIT 10
      `,
      this.prisma.ride.groupBy({
        by: ['rideType'],
        where: {
          createdAt: { gte: startDate },
        },
        _count: true,
      }),
      this.prisma.ride.groupBy({
        by: ['status'],
        where: {
          createdAt: { gte: startDate },
        },
        _count: true,
      }),
    ]);

    return {
      ridesOverTime,
      revenueOverTime,
      topDrivers,
      ridesByType,
      ridesByStatus,
      period,
    };
  }

  async getActiveRidesMap() {
    const activeRides = await this.prisma.ride.findMany({
      where: {
        status: {
          in: ['REQUESTED', 'ACCEPTED', 'DRIVER_ARRIVING', 'ARRIVED', 'IN_PROGRESS'],
        },
      },
      include: {
        rider: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        driver: {
          select: {
            id: true,
            currentLat: true,
            currentLng: true,
            name: true,
            vehicle: {
              select: {
                make: true,
                model: true,
                licensePlate: true,
              },
            },
          },
        },
      },
    });

    return activeRides;
  }

  async getDriverDocuments(driverId: string) {
    // Check if driver exists
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: {
        documents: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!driver) {
      throw new NotFoundException('Driver not found');
    }

    return {
      driver: {
        id: driver.id,
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
      },
      documents: driver.documents,
    };
  }

  async verifyDocument(documentId: string, verifyDto: VerifyDocumentDto) {
    const document = await this.prisma.driverDocument.findUnique({
      where: { id: documentId },
      include: {
        driver: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!document) {
      throw new NotFoundException('Document not found');
    }

    // Update document status
    const updatedDocument = await this.prisma.driverDocument.update({
      where: { id: documentId },
      data: {
        status: verifyDto.status,
        verifiedAt: new Date(),
        rejectionReason: verifyDto.rejectionReason || null,
      },
    });

    // Create notification for driver
    await this.prisma.notification.create({
      data: {
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        recipientId: document.driver.id,
        recipientType: 'driver',
        title:
          verifyDto.status === 'APPROVED'
            ? 'Document Approved'
            : 'Document Rejected',
        body:
          verifyDto.status === 'APPROVED'
            ? `Your ${document.type.replace(/_/g, ' ')} has been approved.`
            : `Your ${document.type.replace(/_/g, ' ')} was rejected. ${verifyDto.rejectionReason || ''}`,
        isRead: false,
        pushSent: false,
      },
    });

    return {
      success: true,
      document: updatedDocument,
    };
  }

  async getPendingDocuments() {
    const pendingDocuments = await this.prisma.driverDocument.findMany({
      where: {
        status: 'PENDING',
      },
      include: {
        driver: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return {
      total: pendingDocuments.length,
      documents: pendingDocuments,
    };
  }
}
