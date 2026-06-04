import { Module } from '@nestjs/common';
import { RidesController } from './rides.controller';
import { RidesService } from './rides.service';
import { PricingModule } from '../pricing/pricing.module';
import { WebSocketModule } from '../websocket/websocket.module';

@Module({
  imports: [PricingModule, WebSocketModule],
  controllers: [RidesController],
  providers: [RidesService],
  exports: [RidesService],
})
export class RidesModule {}
