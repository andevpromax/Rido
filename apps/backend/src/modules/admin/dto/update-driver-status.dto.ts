import { IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { DriverStatus } from '@prisma/client';

export class UpdateDriverStatusDto {
  @ApiProperty({ enum: DriverStatus, example: 'APPROVED' })
  @IsEnum(DriverStatus)
  status: DriverStatus;
}
