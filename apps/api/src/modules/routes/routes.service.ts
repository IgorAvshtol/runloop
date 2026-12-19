import { Injectable } from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { RoutingProvider } from '../routing/routing-provider';
import { GenerateRouteDto } from './dto/generate-route.dto';

const CANDIDATE_COUNT = 5;
const MAX_SEED = 2147483647;

@Injectable()
export class RoutesService {
  constructor(private readonly routing: RoutingProvider) {}

  async generate(input: GenerateRouteDto) {
    const seeds = new Set<number>();
    while (seeds.size < CANDIDATE_COUNT) {
      seeds.add(randomInt(1, MAX_SEED));
    }

    const results = await Promise.allSettled(
      [...seeds].map((seed) =>
        this.routing.generateRoundTrip({ ...input, seed }),
      ),
    );
    const candidates = results.flatMap((result, index) =>
      result.status === 'fulfilled'
        ? [
            {
              requestedDistanceMeters: input.distanceMeters,
              ...result.value,
              seed: [...seeds][index],
            },
          ]
        : [],
    );

    if (!candidates.length) {
      const failed = results.find(
        (result): result is PromiseRejectedResult =>
          result.status === 'rejected',
      );
      throw failed?.reason ?? new Error('No routes were generated');
    }

    candidates.sort(
      (left, right) =>
        Math.abs(left.distanceMeters - input.distanceMeters) -
        Math.abs(right.distanceMeters - input.distanceMeters),
    );
    const [route, ...alternatives] = candidates;
    return { ...route, alternatives };
  }
}
