import { useState } from 'react'
import type { Coordinates } from '../../../shared/types/coordinates'

export function useGeolocation() {
  const [position, setPosition] = useState<Coordinates | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const locate = (onSuccess: (coordinates: Coordinates) => void) => {
    setError(null)
    if (!navigator.geolocation) {
      setError('Геолокация не поддерживается этим браузером.')
      return
    }

    setIsLoading(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const coordinates = { lat: coords.latitude, lng: coords.longitude }
        setPosition(coordinates)
        setIsLoading(false)
        onSuccess(coordinates)
      },
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? 'Нет разрешения на определение местоположения.'
          : error.code === error.TIMEOUT
            ? 'Не удалось определить местоположение вовремя.'
            : 'Не удалось определить местоположение.'
        setError(message)
        setIsLoading(false)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 },
    )
  }

  return { position, isLoading, error, locate }
}
