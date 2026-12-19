import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { GenerateRouteDto } from './dto/generate-route.dto';
import { RoutesService } from './routes.service';

@Controller('routes')
export class RoutesController {
  constructor(private readonly routes: RoutesService) {}

  @Post('generate')
  @HttpCode(200)
  generate(@Body() input: GenerateRouteDto) {
    return this.routes.generate(input);
  }
}
