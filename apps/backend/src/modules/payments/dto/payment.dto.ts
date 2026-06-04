import { IsString, IsNumber, IsOptional, IsEnum, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaymentMethod } from '@prisma/client';

export class AddPaymentMethodDto {
  @ApiProperty({ description: 'Stripe payment method ID from client' })
  @IsString()
  paymentMethodId: string;

  @ApiProperty({ description: 'Set as default payment method', required: false })
  @IsOptional()
  isDefault?: boolean;
}

export class ProcessPaymentDto {
  @ApiProperty({ description: 'Ride ID to process payment for' })
  @IsString()
  rideId: string;

  @ApiProperty({ description: 'Payment method ID (optional, uses default if not provided)', required: false })
  @IsOptional()
  @IsString()
  paymentMethodId?: string;
}

export class RefundPaymentDto {
  @ApiProperty({ description: 'Payment ID to refund' })
  @IsString()
  paymentId: string;

  @ApiProperty({ description: 'Refund amount (optional, full refund if not provided)', required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number;

  @ApiProperty({ description: 'Reason for refund', required: false })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class CreateSetupIntentDto {
  // No fields needed - uses authenticated user
}
