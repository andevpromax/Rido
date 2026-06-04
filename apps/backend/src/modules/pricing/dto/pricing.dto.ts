import { IsNotEmpty, IsNumber, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { RideType } from '@prisma/client';

export class EstimatePriceDto {
  @ApiProperty({ example: 40.7128 })
  @IsNumber()
  @IsNotEmpty()
  pickupLat: number;

  @ApiProperty({ example: -74.0060 })
  @IsNumber()
  @IsNotEmpty()
  pickupLng: number;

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
