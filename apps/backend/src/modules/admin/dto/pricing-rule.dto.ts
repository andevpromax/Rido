import { IsEnum, IsNumber, IsOptional, IsBoolean, IsString, Min } from 'class-validator';
import { ApiProperty, PartialType } from '@nestjs/swagger';
import { RideType } from '@prisma/client';

export class CreatePricingRuleDto {
  @ApiProperty({ example: 'Standard Economy Pricing' })
  @IsString()
  name: string;

  @ApiProperty({ enum: RideType, example: 'ECONOMY' })
  @IsEnum(RideType)
  rideType: RideType;

  @ApiProperty({ example: 2.5 })
  @IsNumber()
  @Min(0)
  baseFare: number;

  @ApiProperty({ example: 1.2 })
  @IsNumber()
  @Min(0)
  perKmRate: number;

  @ApiProperty({ example: 0.3 })
  @IsNumber()
  @Min(0)
  perMinuteRate: number;

  @ApiProperty({ example: 0.5 })
  @IsNumber()
  @Min(0)
  bookingFee: number;

  @ApiProperty({ example: 5.0 })
  @IsNumber()
  @Min(0)
  minimumFare: number;

  @ApiProperty({ example: 1.5, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  surgeMultiplier?: number;

  @ApiProperty({ example: true, required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePricingRuleDto extends PartialType(CreatePricingRuleDto) {}
