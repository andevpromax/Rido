import { Controller, Get, Patch, Post, Body, Param, Query, UseGuards, Request, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DriversService } from './drivers.service';
import { multerConfig } from '../../config/multer.config';
import {
  UpdateDriverProfileDto,
  UpdateDriverStatusDto,
  UpdateDriverLocationDto,
  UpdateVehicleDto,
  AcceptRideDto,
  RejectRideDto,
  UpdateRideStatusDto,
} from './dto/driver.dto';
import { UploadDocumentDto } from './dto/upload-document.dto';

@ApiTags('Drivers')
@Controller('drivers')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class DriversController {
  constructor(private driversService: DriversService) {}

  @Get('profile')
  @ApiOperation({ summary: 'Get driver profile' })
  async getProfile(@Request() req) {
    return this.driversService.getProfile(req.user.userId);
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update driver profile' })
  async updateProfile(@Request() req, @Body() updateDto: UpdateDriverProfileDto) {
    return this.driversService.updateProfile(req.user.userId, updateDto);
  }

  @Patch('vehicle')
  @ApiOperation({ summary: 'Update vehicle information' })
  async updateVehicle(@Request() req, @Body() updateDto: UpdateVehicleDto) {
    return this.driversService.updateVehicle(req.user.userId, updateDto);
  }

  @Patch('status')
  @ApiOperation({ summary: 'Toggle driver online/offline status' })
  async updateStatus(@Request() req, @Body() updateDto: UpdateDriverStatusDto) {
    return this.driversService.updateStatus(req.user.userId, updateDto.isOnline);
  }

  @Patch('location')
  @ApiOperation({ summary: 'Update driver current location' })
  async updateLocation(@Request() req, @Body() updateDto: UpdateDriverLocationDto) {
    return this.driversService.updateLocation(req.user.userId, updateDto.lat, updateDto.lng);
  }

  @Post('rides/accept')
  @ApiOperation({ summary: 'Accept a ride request' })
  async acceptRide(@Request() req, @Body() acceptDto: AcceptRideDto) {
    return this.driversService.acceptRide(req.user.userId, acceptDto);
  }

  @Post('rides/reject')
  @ApiOperation({ summary: 'Reject a ride request' })
  async rejectRide(@Request() req, @Body() rejectDto: RejectRideDto) {
    return this.driversService.rejectRide(req.user.userId, rejectDto);
  }

  @Patch('rides/:id/status')
  @ApiOperation({ summary: 'Update ride status (arriving, arrived, in progress, completed)' })
  async updateRideStatus(
    @Request() req,
    @Param('id') rideId: string,
    @Body() updateDto: UpdateRideStatusDto,
  ) {
    return this.driversService.updateRideStatus(req.user.userId, rideId, updateDto);
  }

  @Get('rides/active')
  @ApiOperation({ summary: 'Get driver\'s active ride' })
  async getActiveRide(@Request() req) {
    return this.driversService.getActiveRide(req.user.userId);
  }

  @Get('rides/history')
  @ApiOperation({ summary: 'Get driver\'s ride history' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  async getRideHistory(
    @Request() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.driversService.getRideHistory(
      req.user.userId,
      page ? parseInt(page) : 1,
      limit ? parseInt(limit) : 20,
    );
  }

  @Get('earnings')
  @ApiOperation({ summary: 'Get driver earnings' })
  @ApiQuery({ name: 'startDate', required: false, type: String })
  @ApiQuery({ name: 'endDate', required: false, type: String })
  async getEarnings(
    @Request() req,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.driversService.getEarnings(
      req.user.userId,
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  @Post('documents')
  @ApiOperation({ summary: 'Upload driver document' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file', multerConfig))
  async uploadDocument(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadDto: UploadDocumentDto,
  ) {
    return this.driversService.uploadDocument(req.user.userId, file, uploadDto);
  }

  @Get('documents')
  @ApiOperation({ summary: 'Get all driver documents' })
  async getDocuments(@Request() req) {
    return this.driversService.getDocuments(req.user.userId);
  }

  @Get('documents/:id')
  @ApiOperation({ summary: 'Get specific document details' })
  async getDocument(@Request() req, @Param('id') documentId: string) {
    return this.driversService.getDocument(req.user.userId, documentId);
  }

  @Get('onboarding/status')
  @ApiOperation({ summary: 'Get driver onboarding status' })
  async getOnboardingStatus(@Request() req) {
    return this.driversService.getOnboardingStatus(req.user.userId);
  }
}
