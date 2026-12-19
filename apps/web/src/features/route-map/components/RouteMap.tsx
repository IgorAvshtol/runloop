import { useEffect, useMemo } from 'react'
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { LatLngTuple } from 'leaflet'
import type { GeneratedRoute } from '../../route-generator'
import type { Coordinates } from '../../../shared/types/coordinates'
import 'leaflet/dist/leaflet.css'

const DEFAULT_CENTER: Coordinates = { lat: 53.9006, lng: 27.559 }

interface RouteMapProps {
  position: Coordinates | null
  start: Coordinates | null
  route: GeneratedRoute | undefined
  onStartChange: (coordinates: Coordinates) => void
}

function MapController({ start, position, onStartChange, routePositions }: RouteMapProps & { routePositions: LatLngTuple[] }) {
  const map = useMap()
  useMapEvents({
    click: ({ latlng }) => onStartChange({ lat: latlng.lat, lng: latlng.lng }),
  })

  useEffect(() => {
    if (position && start === position) map.setView(position, 15)
  }, [map, position, start])

  useEffect(() => {
    if (routePositions.length) map.fitBounds(routePositions, { padding: [30, 30] })
  }, [map, routePositions])

  return null
}

export function RouteMap({ position, start, route, onStartChange }: RouteMapProps) {
  const routePositions = useMemo<LatLngTuple[]>(
    () => route?.geometry.coordinates.map(([lng, lat]) => [lat, lng]) ?? [],
    [route],
  )
  return (
    <MapContainer center={DEFAULT_CENTER} zoom={13} className="route-map">
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      <MapController position={position} start={start} route={route} onStartChange={onStartChange} routePositions={routePositions} />
      {route && <Polyline positions={routePositions} pathOptions={{ color: '#7c3aed', weight: 5 }} />}
      {position && <CircleMarker center={position} radius={8} pathOptions={{ color: '#2563eb' }} />}
      {start && <CircleMarker center={start} radius={12} pathOptions={{ color: '#16a34a' }} />}
    </MapContainer>
  )
}
