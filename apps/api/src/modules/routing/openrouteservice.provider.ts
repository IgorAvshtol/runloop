import {
  BadGatewayException,
  GatewayTimeoutException,
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  RoutingProvider,
  RoutingRequest,
  RoutingResult,
} from './routing-provider';

const DIRECTIONS_URL =
  'https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson';
const TIMEOUT_MS = 10000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseResult(value: unknown): RoutingResult {
  if (
    !isRecord(value) ||
    value.type !== 'FeatureCollection' ||
    !Array.isArray(value.features)
  ) {
    throw new BadGatewayException('Invalid routing provider response');
  }
  const feature: unknown = value.features[0];
  if (
    !isRecord(feature) ||
    !isRecord(feature.geometry) ||
    !isRecord(feature.properties) ||
    !isRecord(feature.properties.summary)
  ) {
    throw new BadGatewayException('Invalid routing provider response');
  }
  const { geometry } = feature;
  const distance: unknown = feature.properties.summary.distance;
  if (
    geometry.type !== 'LineString' ||
    !Array.isArray(geometry.coordinates) ||
    geometry.coordinates.length < 2 ||
    typeof distance !== 'number' ||
    !Number.isFinite(distance) ||
    distance <= 0
  ) {
    throw new BadGatewayException('Invalid routing provider response');
  }
  const coordinates: [number, number][] = [];
  for (const point of geometry.coordinates as unknown[]) {
    if (
      !Array.isArray(point) ||
      point.length !== 2 ||
      typeof point[0] !== 'number' ||
      !Number.isFinite(point[0]) ||
      point[0] < -180 ||
      point[0] > 180 ||
      typeof point[1] !== 'number' ||
      !Number.isFinite(point[1]) ||
      point[1] < -90 ||
      point[1] > 90
    ) {
      throw new BadGatewayException('Invalid routing provider response');
    }
    coordinates.push([point[0], point[1]]);
  }
  return {
    distanceMeters: distance,
    geometry: { type: 'LineString', coordinates },
  };
}

@Injectable()
export class OpenRouteServiceProvider extends RoutingProvider {
  constructor(private readonly config: ConfigService) {
    super();
  }

  async generateRoundTrip(request: RoutingRequest): Promise<RoutingResult> {
    const key = this.config.get<string>('OPENROUTESERVICE_API_KEY')?.trim();

    if (!key)
      throw new ServiceUnavailableException(
        'Routing service is not configured',
      );

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await fetch(DIRECTIONS_URL, {
        method: 'POST',
        headers: { Authorization: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coordinates: [[request.start.lng, request.start.lat]],
          options: {
            round_trip: {
              length: request.distanceMeters,
              points: 3,
              seed: request.seed,
            },
          },
          extra_info: ['waytype', 'surface', 'green', 'noise'],
          instructions: false,
        }),
        signal: controller.signal,
      });
      if (response.status === 429) {
        throw new HttpException(
          'Routing provider rate limit exceeded',
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }
      if ([400, 404, 422].includes(response.status)) {
        throw new UnprocessableEntityException(
          'Unable to generate a route for this location',
        );
      }
      if (!response.ok)
        throw new BadGatewayException('Routing provider request failed');
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        if (controller.signal.aborted)
          throw new GatewayTimeoutException('Routing provider timed out');
        throw new BadGatewayException('Invalid routing provider response');
      }
      return parseResult(body);
    } catch (error: unknown) {
      if (error instanceof HttpException) throw error;
      if (controller.signal.aborted)
        throw new GatewayTimeoutException('Routing provider timed out');
      throw new BadGatewayException('Routing provider is unavailable');
    } finally {
      clearTimeout(timer);
    }
  }
}
