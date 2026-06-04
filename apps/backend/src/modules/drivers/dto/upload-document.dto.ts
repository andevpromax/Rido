import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum DocumentType {
  DRIVERS_LICENSE = 'DRIVERS_LICENSE',
  VEHICLE_REGISTRATION = 'VEHICLE_REGISTRATION',
  INSURANCE = 'INSURANCE',
  VEHICLE_PHOTO_FRONT = 'VEHICLE_PHOTO_FRONT',
  VEHICLE_PHOTO_BACK = 'VEHICLE_PHOTO_BACK',
  VEHICLE_PHOTO_INTERIOR = 'VEHICLE_PHOTO_INTERIOR',
  PROFILE_PHOTO = 'PROFILE_PHOTO',
}

export class UploadDocumentDto {
  @IsEnum(DocumentType)
  type: DocumentType;

  @IsOptional()
  @IsString()
  expiryDate?: string; // ISO date string for licenses and registrations
}
