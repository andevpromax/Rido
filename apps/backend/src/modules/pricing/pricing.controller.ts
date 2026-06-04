import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import { EstimatePriceDto } from './dto/pricing.dto';

@ApiTags('Pricing')
@Controller('pricing')
export class PricingController {
  constructor(private pricingService: PricingService) {}

  @Post('estimate')
  @ApiOperation({ summary: 'Estimate ride price' })
  async estimatePrice(@Body() estimateDto: EstimatePriceDto) {
    return this.pricingService.estimatePrice(estimateDto);
  }
}
