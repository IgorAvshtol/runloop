export interface RoutingRequest {
  start: { lat: number; lng: number };
  distanceMeters: number;
  seed: number;
}

export interface RoutingResult {
  distanceMeters: number;
  geometry: { type: 'LineString'; coordinates: [number, number][] };
}

export abstract class RoutingProvider {
  abstract generateRoundTrip(request: RoutingRequest): Promise<RoutingResult>;
}
