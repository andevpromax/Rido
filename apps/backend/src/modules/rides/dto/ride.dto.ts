import { IsNotEmpty, IsString, IsNumber, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { RideType, CancellationReason } from '@prisma/client';

export class CreateRideDto {
  @ApiProperty({ example: '123 Main St, New York, NY' })
  @IsString()
  @IsNotEmpty()
  pickupAddress: string;

  @ApiProperty({ example: 40.7128 })
  @IsNumber()
  @IsNotEmpty()
  pickupLat: number;

  @ApiProperty({ example: -74.0060 })
  @IsNumber()
  @IsNotEmpty()
  pickupLng: number;

  @ApiProperty({ example: '456 Park Ave, New York, NY' })
  @IsString()
  @IsNotEmpty()
  destinationAddress: string;

  @ApiProperty({ example: 40.7580 })
  @IsNumber()
  @IsNotEmpty()
  destinationLat: number;

  @ApiProperty({ example: -73.9855 })
  @IsNumber()
  @IsNotEmpty()
  destinationLng: number;

  @ApiProperty({ example: 'ECONOMY', enum: ['ECONOMY', 'COMFORT', 'XL'] })
  @IsEnum(RideType)
  @IsNotEmpty()
  rideType: RideType;
}

export class CancelRideDto {
  @ApiProperty({ example: 'RIDER_CANCELLED', enum: ['RIDER_CANCELLED', 'DRIVER_CANCELLED', 'OTHER'] })
  @IsEnum(CancellationReason)
  @IsOptional()
  reason?: CancellationReason;
}
