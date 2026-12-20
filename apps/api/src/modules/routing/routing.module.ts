import { Module } from '@nestjs/common';
import { OpenRouteServiceProvider } from './openrouteservice.provider';
import { RoutingProvider } from './routing-provider'



@Module({
  providers: [{ provide: RoutingProvider, useClass: OpenRouteServiceProvider }],
  exports: [RoutingProvider],
})
export class RoutingModule {}
