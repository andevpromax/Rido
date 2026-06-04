import { Injectable } from '@nestjs/common';
import { Expo, ExpoPushMessage, ExpoPushTicket } from 'expo-server-sdk';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PushNotificationService {
  private expo: Expo;

  constructor(private prisma: PrismaService) {
    this.expo = new Expo();
  }

  /**
   * Send push notification to a user or driver
   */
  async sendPushNotification(
    recipientId: string,
    recipientType: 'user' | 'driver',
    title: string,
    body: string,
    data?: any,
  ): Promise<void> {
    try {
      // Get push token from database
      const pushToken = await this.getPushToken(recipientId, recipientType);
      
      if (!pushToken || !Expo.isExpoPushToken(pushToken)) {
        console.log(`Invalid or missing push token for ${recipientType} ${recipientId}`);
        return;
      }

      // Create message
      const message: ExpoPushMessage = {
        to: pushToken,
        sound: 'default',
        title,
        body,
        data: data || {},
        priority: 'high',
      };

      // Send notification
      const chunks = this.expo.chunkPushNotifications([message]);
      const tickets: ExpoPushTicket[] = [];

      for (const chunk of chunks) {
        try {
          const ticketChunk = await this.expo.sendPushNotificationsAsync(chunk);
          tickets.push(...ticketChunk);
        } catch (error) {
          console.error('Error sending push notification chunk:', error);
        }
      }

      // Log results
      for (const ticket of tickets) {
        if (ticket.status === 'error') {
          console.error('Push notification error:', ticket.message);
        }
      }

      // Update notification record
      await this.markNotificationAsSent(recipientId, recipientType, title);
    } catch (error) {
      console.error('Failed to send push notification:', error);
    }
  }

  /**
   * Send push notifications to multiple recipients
   */
  async sendBulkPushNotifications(
    recipients: Array<{ id: string; type: 'user' | 'driver' }>,
    title: string,
    body: string,
    data?: any,
  ): Promise<void> {
    const messages: ExpoPushMessage[] = [];

    for (const recipient of recipients) {
      const pushToken = await this.getPushToken(recipient.id, recipient.type);
      
      if (pushToken && Expo.isExpoPushToken(pushToken)) {
        messages.push({
          to: pushToken,
          sound: 'default',
          title,
          body,
          data: data || {},
          priority: 'high',
        });
      }
    }

    if (messages.length === 0) {
      console.log('No valid push tokens found for bulk notification');
      return;
    }

    // Send in chunks
    const chunks = this.expo.chunkPushNotifications(messages);
    
    for (const chunk of chunks) {
      try {
        await this.expo.sendPushNotificationsAsync(chunk);
      } catch (error) {
        console.error('Error sending bulk push notifications:', error);
      }
    }
  }

  /**
   * Save or update push token for user/driver
   */
  async savePushToken(
    userId: string,
    userType: 'user' | 'driver',
    pushToken: string,
  ): Promise<void> {
    if (!Expo.isExpoPushToken(pushToken)) {
      throw new Error('Invalid Expo push token');
    }

    try {
      if (userType === 'user') {
        await this.prisma.user.update({
          where: { id: userId },
          data: { pushToken },
        });
      } else {
        await this.prisma.driver.update({
          where: { id: userId },
          data: { pushToken },
        });
      }
    } catch (error) {
      console.error('Failed to save push token:', error);
      throw error;
    }
  }

  /**
   * Get push token from database
   */
  private async getPushToken(
    userId: string,
    userType: 'user' | 'driver',
  ): Promise<string | null> {
    try {
      if (userType === 'user') {
        const user = await this.prisma.user.findUnique({
          where: { id: userId },
          select: { pushToken: true },
        });
        return user?.pushToken || null;
      } else {
        const driver = await this.prisma.driver.findUnique({
          where: { id: userId },
          select: { pushToken: true },
        });
        return driver?.pushToken || null;
      }
    } catch (error) {
      console.error('Failed to get push token:', error);
      return null;
    }
  }

  /**
   * Mark notification as sent in database
   */
  private async markNotificationAsSent(
    recipientId: string,
    recipientType: string,
    title: string,
  ): Promise<void> {
    try {
      const notification = await this.prisma.notification.findFirst({
        where: {
          recipientId,
          recipientType,
          title,
          pushSent: false,
        },
        orderBy: { createdAt: 'desc' },
      });

      if (notification) {
        await this.prisma.notification.update({
          where: { id: notification.id },
          data: { pushSent: true },
        });
      }
    } catch (error) {
      console.error('Failed to mark notification as sent:', error);
    }
  }
}
