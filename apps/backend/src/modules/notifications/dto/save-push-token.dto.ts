import { IsString, IsNotEmpty } from 'class-validator';

export class SavePushTokenDto {
  @IsString()
  @IsNotEmpty()
  pushToken: string;
}
