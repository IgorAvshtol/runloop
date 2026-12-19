import { useMutation } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Coordinates } from '../../shared/types/coordinates'

export interface GeneratedRoute {
  requestedDistanceMeters: number
  distanceMeters: number
  geometry: { type: 'LineString'; coordinates: [number, number][] }
  seed: number
}

export interface RouteGenerationResult extends GeneratedRoute {
  alternatives: GeneratedRoute[]
}

interface RouteRequest {
  start: Coordinates
  distanceMeters: number
  signal: AbortSignal
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isGeneratedRoute(value: unknown): value is GeneratedRoute {
  if (!isRecord(value) || !isRecord(value.geometry)) return false
  const { geometry } = value
  return typeof value.requestedDistanceMeters === 'number' && Number.isFinite(value.requestedDistanceMeters)
    && typeof value.distanceMeters === 'number' && Number.isFinite(value.distanceMeters) && value.distanceMeters > 0
    && typeof value.seed === 'number' && Number.isInteger(value.seed)
    && geometry.type === 'LineString' && Array.isArray(geometry.coordinates) && geometry.coordinates.length >= 2
    && geometry.coordinates.every((point: unknown) => Array.isArray(point) && point.length === 2
      && typeof point[0] === 'number' && Number.isFinite(point[0]) && point[0] >= -180 && point[0] <= 180
      && typeof point[1] === 'number' && Number.isFinite(point[1]) && point[1] >= -90 && point[1] <= 90)
}

function isRouteGenerationResult(value: unknown): value is RouteGenerationResult {
  if (!isGeneratedRoute(value)) return false
  const alternatives = (value as unknown as Record<string, unknown>).alternatives
  return Array.isArray(alternatives) && alternatives.every(isGeneratedRoute)
}

async function generateRoute({ start, distanceMeters, signal }: RouteRequest): Promise<RouteGenerationResult> {
  let response: Response
  try {
    response = await fetch('/api/routes/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ start, distanceMeters }),
      signal,
    })
  } catch {
    throw new Error('Не удалось связаться с сервером. Проверьте подключение и повторите попытку.')
  }
  if (!response.ok) {
    if (response.status === 422) throw new Error('Не удалось построить маршрут от этой точки. Попробуйте выбрать другую точку или дистанцию.')
    if (response.status === 503) throw new Error('Сервис маршрутов временно недоступен. Попробуйте позже.')
    if (response.status === 504) throw new Error('Сервис маршрутов не ответил вовремя. Попробуйте ещё раз.')
    if (response.status === 400) throw new Error('Проверьте стартовую точку и дистанцию.')
    throw new Error('Не удалось построить маршрут. Попробуйте ещё раз.')
  }
  let result: unknown
  try {
    result = await response.json()
  } catch {
    throw new Error('Сервер вернул некорректный маршрут. Попробуйте ещё раз.')
  }
  if (!isRouteGenerationResult(result)) throw new Error('Сервер вернул некорректный маршрут. Попробуйте ещё раз.')
  return result
}

export function useRouteGenerator() {
  const controller = useRef<AbortController | null>(null)
  const [selectedSeed, setSelectedSeed] = useState<number | null>(null)
  const mutation = useMutation({ mutationFn: generateRoute, retry: false })
  useEffect(() => () => controller.current?.abort(), [])

  function clearRoute() {
    controller.current?.abort()
    controller.current = null
    setSelectedSeed(null)
    mutation.reset()
  }

  function generate(start: Coordinates, distanceMeters: number) {
    controller.current?.abort()
    controller.current = new AbortController()
    setSelectedSeed(null)
    mutation.mutate({ start, distanceMeters, signal: controller.current.signal })
  }

  const routes = useMemo(
    () => mutation.data ? [mutation.data, ...mutation.data.alternatives] : [],
    [mutation.data],
  )
  const route = routes.find((candidate) => candidate.seed === selectedSeed) ?? routes[0]

  return {
    route,
    alternatives: routes.filter((candidate) => candidate.seed !== route?.seed),
    error: mutation.error,
    isLoading: mutation.isPending,
    clearRoute,
    generate,
    selectRoute: setSelectedSeed,
  }
}
