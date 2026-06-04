import {
  Controller,
  Get,
  Put,
  Delete,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { NotificationsService } from './notifications.service';
import { PushNotificationService } from '../../services/push-notification.service';
import { SavePushTokenDto } from './dto/save-push-token.dto';

@ApiTags('Notifications')
@Controller('notifications')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class NotificationsController {
  constructor(
    private notificationsService: NotificationsService,
    private pushNotificationService: PushNotificationService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get user notifications' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getNotifications(
    @Request() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userType = req.user.role === 'driver' ? 'driver' : 'user';
    return this.notificationsService.getNotifications(
      req.user.userId,
      userType,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
    );
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Get unread notification count' })
  async getUnreadCount(@Request() req) {
    const userType = req.user.role === 'driver' ? 'driver' : 'user';
    const count = await this.notificationsService.getUnreadCount(
      req.user.userId,
      userType,
    );
    return { count };
  }

  @Put(':id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  async markAsRead(@Request() req, @Param('id') notificationId: string) {
    return this.notificationsService.markAsRead(notificationId, req.user.userId);
  }

  @Put('mark-all-read')
  @ApiOperation({ summary: 'Mark all notifications as read' })
  async markAllAsRead(@Request() req) {
    const userType = req.user.role === 'driver' ? 'driver' : 'user';
    return this.notificationsService.markAllAsRead(req.user.userId, userType);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete notification' })
  async deleteNotification(@Request() req, @Param('id') notificationId: string) {
    return this.notificationsService.deleteNotification(
      notificationId,
      req.user.userId,
    );
  }

  @Post('register-token')
  @ApiOperation({ summary: 'Register push notification token' })
  async registerPushToken(@Request() req, @Body() dto: SavePushTokenDto) {
    const userType = req.user.role === 'driver' ? 'driver' : 'user';
    await this.pushNotificationService.savePushToken(
      req.user.userId,
      userType,
      dto.pushToken,
    );
    return { success: true };
  }
}
