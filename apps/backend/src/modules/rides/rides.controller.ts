import { Controller, Get, Post, Patch, Param, Query, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RidesService } from './rides.service';
import { CreateRideDto, CancelRideDto } from './dto/ride.dto';
import { RideStatus } from '@prisma/client';

@ApiTags('Rides')
@Controller('rides')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RidesController {
  constructor(private ridesService: RidesService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new ride request' })
  async createRide(@Request() req, @Body() createRideDto: CreateRideDto) {
    return this.ridesService.createRide(req.user.userId, createRideDto);
  }

  @Get('active')
  @ApiOperation({ summary: 'Get active ride for current user' })
  async getActiveRide(@Request() req) {
    return this.ridesService.getActiveRide(req.user.userId);
  }

  @Get('history')
  @ApiOperation({ summary: 'Get ride history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, enum: RideStatus })
  async getRideHistory(
    @Request() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: RideStatus,
  ) {
    return this.ridesService.getRideHistory(
      req.user.userId,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
      status,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get ride by ID' })
  async getRide(@Param('id') id: string) {
    return this.ridesService.getRideById(id);
  }

  @Patch(':id/cancel')
  @ApiOperation({ summary: 'Cancel a ride' })
  async cancelRide(
    @Request() req,
    @Param('id') id: string,
    @Body() cancelDto: CancelRideDto,
  ) {
    return this.ridesService.cancelRide(id, req.user.userId, cancelDto);
  }
}
