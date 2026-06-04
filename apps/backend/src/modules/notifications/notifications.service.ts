import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PushNotificationService } from '../../services/push-notification.service';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private pushNotificationService: PushNotificationService,
  ) {}

  /**
   * Create and send a notification
   */
  async createNotification(
    recipientId: string,
    recipientType: 'user' | 'driver',
    title: string,
    body: string,
    data?: any,
  ) {
    // Create notification in database
    const notification = await this.prisma.notification.create({
      data: {
        id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        recipientId,
        recipientType,
        title,
        body,
        data: data || {},
        isRead: false,
        pushSent: false,
      },
    });

    // Send push notification
    await this.pushNotificationService.sendPushNotification(
      recipientId,
      recipientType,
      title,
      body,
      data,
    );

    return notification;
  }

  /**
   * Get notifications for a user/driver
   */
  async getNotifications(
    userId: string,
    userType: 'user' | 'driver',
    page: number = 1,
    limit: number = 20,
  ) {
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: {
          recipientId: userId,
          recipientType: userType,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.notification.count({
        where: {
          recipientId: userId,
          recipientType: userType,
        },
      }),
    ]);

    const unreadCount = await this.prisma.notification.count({
      where: {
        recipientId: userId,
        recipientType: userType,
        isRead: false,
      },
    });

    return {
      notifications,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      unreadCount,
    };
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification || notification.recipientId !== userId) {
      throw new Error('Notification not found');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });
  }

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(userId: string, userType: 'user' | 'driver') {
    return this.prisma.notification.updateMany({
      where: {
        recipientId: userId,
        recipientType: userType,
        isRead: false,
      },
      data: { isRead: true },
    });
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string) {
    const notification = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification || notification.recipientId !== userId) {
      throw new Error('Notification not found');
    }

    return this.prisma.notification.delete({
      where: { id: notificationId },
    });
  }

  /**
   * Get unread count
   */
  async getUnreadCount(userId: string, userType: 'user' | 'driver') {
    return this.prisma.notification.count({
      where: {
        recipientId: userId,
        recipientType: userType,
        isRead: false,
      },
    });
  }

  /**
   * Send ride-related notifications
   */
  async sendRideNotification(
    rideId: string,
    event: 'requested' | 'accepted' | 'arriving' | 'arrived' | 'started' | 'completed' | 'cancelled',
  ) {
    const ride = await this.prisma.ride.findUnique({
      where: { id: rideId },
      include: {
        rider: true,
        driver: true,
      },
    });

    if (!ride) return;

    const notifications: Record<string, { rider?: { title: string; body: string }; driver?: { title: string; body: string } }> = {
      requested: {
        driver: {
          title: '🚗 New Ride Request',
          body: `Pickup from ${ride.pickupAddress}`,
        },
      },
      accepted: {
        rider: {
          title: '✅ Driver Assigned',
          body: `${ride.driver?.name || 'Your driver'} is on the way!`,
        },
      },
      arriving: {
        rider: {
          title: '🚕 Driver Arriving',
          body: `${ride.driver?.name || 'Your driver'} will arrive in 2 minutes`,
        },
      },
      arrived: {
        rider: {
          title: '📍 Driver Arrived',
          body: `${ride.driver?.name || 'Your driver'} has arrived at pickup location`,
        },
      },
      started: {
        rider: {
          title: '🎯 Trip Started',
          body: `Heading to ${ride.destinationAddress}`,
        },
      },
      completed: {
        rider: {
          title: '🎉 Trip Completed',
          body: `Thanks for riding! Total: $${ride.finalPrice || ride.estimatedPrice}`,
        },
        driver: {
          title: '💰 Trip Completed',
          body: `You earned $${ride.finalPrice || ride.estimatedPrice}`,
        },
      },
      cancelled: {
        rider: {
          title: '❌ Trip Cancelled',
          body: 'Your ride has been cancelled',
        },
        driver: {
          title: '❌ Trip Cancelled',
          body: 'The ride has been cancelled',
        },
      },
    };

    const config = notifications[event];

    // Send to rider
    if (config?.rider) {
      await this.createNotification(
        ride.riderId,
        'user',
        config.rider.title,
        config.rider.body,
        { rideId, event },
      );
    }

    // Send to driver
    if (config?.driver && ride.driverId) {
      await this.createNotification(
        ride.driverId,
        'driver',
        config.driver.title,
        config.driver.body,
        { rideId, event },
      );
    }
  }
}
