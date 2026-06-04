import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { RegisterDto, VerifyOtpDto, ResendOtpDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto) {
    const { phone, email, name, role } = registerDto;

    // Check if user/driver already exists
    if (role === 'RIDER') {
      const existingUser = await this.prisma.user.findUnique({ where: { phone } });
      if (existingUser) {
        // If user exists, just send OTP
        const otp = this.generateOtp();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await this.prisma.otpCode.create({
          data: { phone, email: email || null, code: otp, expiresAt },
        });

        console.log(`📱 OTP for ${phone}: ${otp}`);
        return {
          message: 'OTP sent to phone',
          otpSent: true,
          ...(process.env.NODE_ENV === 'development' && { otp }),
        };
      }

      // Create new user
      await this.prisma.user.create({
        data: {
          phone,
          email: email || null,
          name,
          role: 'RIDER',
          phoneVerified: false,
        },
      });
    } else if (role === 'DRIVER') {
      const existingDriver = await this.prisma.driver.findUnique({ where: { phone } });
      if (existingDriver) {
        // If driver exists, just send OTP
        const otp = this.generateOtp();
        const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

        await this.prisma.otpCode.create({
          data: { phone, email: email || null, code: otp, expiresAt },
        });

        console.log(`📱 OTP for ${phone}: ${otp}`);
        return {
          message: 'OTP sent to phone',
          otpSent: true,
          ...(process.env.NODE_ENV === 'development' && { otp }),
        };
      }

      // Create new driver
      await this.prisma.driver.create({
        data: {
          phone,
          email: email || null,
          name,
          status: 'PENDING_APPROVAL',
          phoneVerified: false,
        },
      });
    }

    // Generate OTP (6-digit code)
    const otp = this.generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // Store OTP in database
    await this.prisma.otpCode.create({
      data: {
        phone,
        email: email || null,
        code: otp,
        expiresAt,
      },
    });

    // In production, send OTP via SMS (Twilio, AWS SNS, etc.)
    // For MVP, we'll just log it
    console.log(`📱 OTP for ${phone}: ${otp}`);

    return {
      message: 'OTP sent to phone',
      otpSent: true,
      // In development, return OTP for easy testing
      ...(process.env.NODE_ENV === 'development' && { otp }),
    };
  }

  async verifyOtp(verifyOtpDto: VerifyOtpDto) {
    const { phone, otp } = verifyOtpDto;

    // Find valid OTP
    const otpRecord = await this.prisma.otpCode.findFirst({
      where: {
        phone,
        code: otp,
        isUsed: false,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!otpRecord) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    // Mark OTP as used
    await this.prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: {
        isUsed: true,
        usedAt: new Date(),
      },
    });

    // Find or create user/driver
    let user = await this.prisma.user.findUnique({ where: { phone } });
    let driver = await this.prisma.driver.findUnique({ where: { phone } });

    if (!user && !driver) {
      throw new UnauthorizedException('User not found. Please register first.');
    }

    // Generate JWT token
    const payload = user
      ? { userId: user.id, phone: user.phone, role: user.role }
      : { driverId: driver.id, phone: driver.phone, role: 'DRIVER' };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      user: user || driver,
    };
  }

  async resendOtp(resendOtpDto: ResendOtpDto) {
    const { phone } = resendOtpDto;

    // Check if user/driver exists
    const user = await this.prisma.user.findUnique({ where: { phone } });
    const driver = await this.prisma.driver.findUnique({ where: { phone } });

    if (!user && !driver) {
      throw new BadRequestException('No account found with this phone number');
    }

    // Generate new OTP
    const otp = this.generateOtp();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await this.prisma.otpCode.create({
      data: {
        phone,
        code: otp,
        expiresAt,
      },
    });

    console.log(`📱 Resent OTP for ${phone}: ${otp}`);

    return {
      message: 'OTP resent',
      otpSent: true,
      ...(process.env.NODE_ENV === 'development' && { otp }),
    };
  }

  async getMe(userId: string, role: string) {
    if (role === 'RIDER') {
      return await this.prisma.user.findUnique({ where: { id: userId } });
    } else if (role === 'DRIVER') {
      return await this.prisma.driver.findUnique({
        where: { id: userId },
        include: { vehicle: true },
      });
    }
    throw new UnauthorizedException('Invalid role');
  }

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }
}
