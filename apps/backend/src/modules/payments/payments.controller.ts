import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentsService } from './payments.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import {
  AddPaymentMethodDto,
  ProcessPaymentDto,
  RefundPaymentDto,
  CreateSetupIntentDto,
} from './dto/payment.dto';

@ApiTags('Payments')
@ApiBearerAuth()
@Controller('payments')
@UseGuards(JwtAuthGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('setup-intent')
  @ApiOperation({ summary: 'Create setup intent for adding payment method' })
  @ApiResponse({ status: 201, description: 'Setup intent created successfully' })
  async createSetupIntent(@Request() req) {
    return this.paymentsService.createSetupIntent(req.user.userId);
  }

  @Post('methods')
  @ApiOperation({ summary: 'Add payment method' })
  @ApiResponse({ status: 201, description: 'Payment method added successfully' })
  async addPaymentMethod(@Request() req, @Body() dto: AddPaymentMethodDto) {
    return this.paymentsService.addPaymentMethod(
      req.user.userId,
      dto.paymentMethodId,
      dto.isDefault,
    );
  }

  @Get('methods')
  @ApiOperation({ summary: 'Get all payment methods' })
  @ApiResponse({ status: 200, description: 'Payment methods retrieved successfully' })
  async getPaymentMethods(@Request() req) {
    return this.paymentsService.getPaymentMethods(req.user.userId);
  }

  @Post('methods/:id/default')
  @ApiOperation({ summary: 'Set default payment method' })
  @ApiResponse({ status: 200, description: 'Default payment method updated' })
  async setDefaultPaymentMethod(@Request() req, @Param('id') id: string) {
    return this.paymentsService.setDefaultPaymentMethod(req.user.userId, id);
  }

  @Delete('methods/:id')
  @ApiOperation({ summary: 'Remove payment method' })
  @ApiResponse({ status: 200, description: 'Payment method removed successfully' })
  async removePaymentMethod(@Request() req, @Param('id') id: string) {
    return this.paymentsService.removePaymentMethod(req.user.userId, id);
  }

  @Post('process')
  @ApiOperation({ summary: 'Process payment for a ride' })
  @ApiResponse({ status: 201, description: 'Payment processed successfully' })
  async processPayment(@Request() req, @Body() dto: ProcessPaymentDto) {
    return this.paymentsService.processRidePayment(
      dto.rideId,
      req.user.userId,
      dto.paymentMethodId,
    );
  }

  @Get('history')
  @ApiOperation({ summary: 'Get payment history' })
  @ApiResponse({ status: 200, description: 'Payment history retrieved successfully' })
  async getPaymentHistory(
    @Request() req,
    @Query('page') page: string = '1',
    @Query('limit') limit: string = '20',
  ) {
    return this.paymentsService.getPaymentHistory(
      req.user.userId,
      parseInt(page),
      parseInt(limit),
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get payment by ID' })
  @ApiResponse({ status: 200, description: 'Payment retrieved successfully' })
  async getPaymentById(@Request() req, @Param('id') id: string) {
    return this.paymentsService.getPaymentById(id, req.user.userId);
  }

  @Post('refund')
  @ApiOperation({ summary: 'Request refund for payment' })
  @ApiResponse({ status: 201, description: 'Refund processed successfully' })
  async requestRefund(@Request() req, @Body() dto: RefundPaymentDto) {
    return this.paymentsService.requestRefund(
      dto.paymentId,
      req.user.userId,
      dto.amount,
      dto.reason,
    );
  }
}
