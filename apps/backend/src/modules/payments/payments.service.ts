import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StripeService } from './stripe.service';
import { PaymentStatus } from '@prisma/client';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private prisma: PrismaService,
    private stripeService: StripeService,
  ) {}

  /**
   * Create Setup Intent for adding payment method
   */
  async createSetupIntent(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get or create Stripe customer
    const customerId = await this.stripeService.getOrCreateCustomer(
      userId,
      user.email,
      user.name,
    );

    // Create setup intent
    const setupIntent = await this.stripeService.createSetupIntent(customerId);

    return {
      clientSecret: setupIntent.client_secret,
      customerId,
    };
  }

  /**
   * Add payment method for user
   */
  async addPaymentMethod(userId: string, paymentMethodId: string, isDefault: boolean = false) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Get or create Stripe customer
    const customerId = await this.stripeService.getOrCreateCustomer(
      userId,
      user.email,
      user.name,
    );

    // Attach payment method to customer
    await this.stripeService.attachPaymentMethod(paymentMethodId, customerId);

    // Get payment method details
    const paymentMethod = await this.stripeService.getPaymentMethod(paymentMethodId);

    if (!paymentMethod.card) {
      throw new BadRequestException('Only card payment methods are supported');
    }

    // If setting as default, unset other defaults
    if (isDefault) {
      await this.prisma.userPaymentMethod.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      
      // Set as default in Stripe
      await this.stripeService.setCustomerDefaultPaymentMethod(customerId, paymentMethodId);
    }

    // Save to database
    const savedMethod = await this.prisma.userPaymentMethod.create({
      data: {
        userId,
        stripePaymentMethodId: paymentMethodId,
        stripeCustomerId: customerId,
        brand: paymentMethod.card.brand,
        last4: paymentMethod.card.last4,
        expiryMonth: paymentMethod.card.exp_month,
        expiryYear: paymentMethod.card.exp_year,
        isDefault,
        isActive: true,
      },
    });

    return savedMethod;
  }

  /**
   * Get all payment methods for user
   */
  async getPaymentMethods(userId: string) {
    return this.prisma.userPaymentMethod.findMany({
      where: { userId, isActive: true },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  /**
   * Set default payment method
   */
  async setDefaultPaymentMethod(userId: string, paymentMethodId: string) {
    const paymentMethod = await this.prisma.userPaymentMethod.findFirst({
      where: { id: paymentMethodId, userId },
    });

    if (!paymentMethod) {
      throw new NotFoundException('Payment method not found');
    }

    // Unset other defaults
    await this.prisma.userPaymentMethod.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });

    // Set new default
    const updated = await this.prisma.userPaymentMethod.update({
      where: { id: paymentMethodId },
      data: { isDefault: true },
    });

    // Update in Stripe
    if (paymentMethod.stripeCustomerId) {
      await this.stripeService.setCustomerDefaultPaymentMethod(
        paymentMethod.stripeCustomerId,
        paymentMethod.stripePaymentMethodId,
      );
    }

    return updated;
  }

  /**
   * Remove payment method
   */
  async removePaymentMethod(userId: string, paymentMethodId: string) {
    const paymentMethod = await this.prisma.userPaymentMethod.findFirst({
      where: { id: paymentMethodId, userId },
    });

    if (!paymentMethod) {
      throw new NotFoundException('Payment method not found');
    }

    // Detach from Stripe
    try {
      await this.stripeService.detachPaymentMethod(paymentMethod.stripePaymentMethodId);
    } catch (error) {
      this.logger.error('Error detaching payment method from Stripe:', error);
      // Continue even if Stripe fails
    }

    // Soft delete from database
    await this.prisma.userPaymentMethod.update({
      where: { id: paymentMethodId },
      data: { isActive: false },
    });

    return { success: true };
  }

  /**
   * Process payment for a ride
   */
  async processRidePayment(rideId: string, userId: string, paymentMethodId?: string) {
    // Get ride details
    const ride = await this.prisma.ride.findUnique({
      where: { id: rideId },
      include: { rider: true, driver: true },
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    if (ride.riderId !== userId) {
      throw new BadRequestException('You can only pay for your own rides');
    }

    if (ride.status !== 'COMPLETED') {
      throw new BadRequestException('Can only pay for completed rides');
    }

    // Check if already paid
    const existingPayment = await this.prisma.payment.findUnique({
      where: { rideId },
    });

    if (existingPayment && existingPayment.status === PaymentStatus.COMPLETED) {
      throw new BadRequestException('Ride already paid');
    }

    // Get payment method
    let paymentMethodToUse: any;
    if (paymentMethodId) {
      paymentMethodToUse = await this.prisma.userPaymentMethod.findFirst({
        where: { id: paymentMethodId, userId, isActive: true },
      });
    } else {
      // Use default payment method
      paymentMethodToUse = await this.prisma.userPaymentMethod.findFirst({
        where: { userId, isDefault: true, isActive: true },
      });
    }

    if (!paymentMethodToUse) {
      throw new BadRequestException('No payment method available. Please add a payment method.');
    }

    // Use final price or estimated price
    const amount = ride.finalPrice || ride.estimatedPrice;

    try {
      // Create payment intent in Stripe
      const paymentIntent = await this.stripeService.createPaymentIntent(
        amount,
        'USD',
        paymentMethodToUse.stripeCustomerId,
        paymentMethodToUse.stripePaymentMethodId,
        {
          rideId: ride.id,
          riderId: userId,
          driverId: ride.driverId || '',
        },
      );

      // Create or update payment record
      const payment = await this.prisma.payment.upsert({
        where: { rideId },
        create: {
          rideId,
          userId,
          amount,
          currency: 'USD',
          method: 'CARD',
          status: paymentIntent.status === 'succeeded' ? PaymentStatus.COMPLETED : PaymentStatus.PENDING,
          externalId: paymentIntent.id,
          paidAt: paymentIntent.status === 'succeeded' ? new Date() : null,
        },
        update: {
          status: paymentIntent.status === 'succeeded' ? PaymentStatus.COMPLETED : PaymentStatus.PENDING,
          externalId: paymentIntent.id,
          paidAt: paymentIntent.status === 'succeeded' ? new Date() : null,
        },
      });

      return {
        payment,
        paymentIntent: {
          id: paymentIntent.id,
          status: paymentIntent.status,
          amount: paymentIntent.amount / 100,
        },
      };
    } catch (error) {
      this.logger.error('Error processing payment:', error);

      // Create failed payment record
      await this.prisma.payment.upsert({
        where: { rideId },
        create: {
          rideId,
          userId,
          amount,
          currency: 'USD',
          method: 'CARD',
          status: PaymentStatus.FAILED,
        },
        update: {
          status: PaymentStatus.FAILED,
        },
      });

      throw new BadRequestException('Payment failed. Please try again.');
    }
  }

  /**
   * Get payment history for user
   */
  async getPaymentHistory(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [payments, total] = await Promise.all([
      this.prisma.payment.findMany({
        where: { userId },
        include: {
          ride: {
            select: {
              id: true,
              pickupAddress: true,
              destinationAddress: true,
              createdAt: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.payment.count({ where: { userId } }),
    ]);

    return {
      data: payments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Request refund for payment
   */
  async requestRefund(paymentId: string, userId: string, amount?: number, reason?: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { ride: true },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.userId !== userId) {
      throw new BadRequestException('You can only refund your own payments');
    }

    if (payment.status !== PaymentStatus.COMPLETED) {
      throw new BadRequestException('Can only refund completed payments');
    }

    if (payment.refundedAt) {
      throw new BadRequestException('Payment already refunded');
    }

    if (!payment.externalId) {
      throw new BadRequestException('No payment intent found for refund');
    }

    try {
      // Create refund in Stripe
      const refund = await this.stripeService.createRefund(
        payment.externalId,
        amount,
        reason,
      );

      // Update payment record
      const updatedPayment = await this.prisma.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.REFUNDED,
          refundedAt: new Date(),
        },
      });

      return {
        payment: updatedPayment,
        refund: {
          id: refund.id,
          amount: refund.amount / 100,
          status: refund.status,
        },
      };
    } catch (error) {
      this.logger.error('Error processing refund:', error);
      throw new BadRequestException('Refund failed. Please contact support.');
    }
  }

  /**
   * Get payment by ID
   */
  async getPaymentById(paymentId: string, userId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        ride: {
          include: {
            rider: { select: { id: true, name: true, phone: true } },
            driver: { select: { id: true, name: true, phone: true } },
          },
        },
      },
    });

    if (!payment) {
      throw new NotFoundException('Payment not found');
    }

    if (payment.userId !== userId) {
      throw new BadRequestException('Access denied');
    }

    return payment;
  }
}
