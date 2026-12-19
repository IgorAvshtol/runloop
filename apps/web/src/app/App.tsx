import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useGeolocation } from '../features/geolocation'
import { useRouteGenerator } from '../features/route-generator'
import { RouteMap } from '../features/route-map'
import type { Coordinates } from '../shared/types/coordinates'

export default function App() {
  const { position, locate, isLoading: isLocating, error: locationError } = useGeolocation()
  const { route, alternatives, error: routeError, isLoading: isGenerating, clearRoute, generate, selectRoute } = useRouteGenerator()
  const [start, setStart] = useState<Coordinates | null>(null)
  const [distance, setDistance] = useState('5')
  const [validationError, setValidationError] = useState<string | null>(null)
  const selectionVersion = useRef(0)

  function selectStart(coordinates: Coordinates) {
    selectionVersion.current += 1
    clearRoute()
    setValidationError(null)
    setStart(coordinates)
  }

  function locateStart() {
    const version = selectionVersion.current
    locate((coordinates) => {
      if (selectionVersion.current === version) selectStart(coordinates)
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearRoute()
    if (!start) {
      setValidationError('Выберите стартовую точку на карте или определите местоположение.')
      return
    }
    const distanceKm = Number(distance)
    if (!distance.trim() || !Number.isFinite(distanceKm) || distanceKm < 1 || distanceKm > 50) {
      setValidationError('Введите дистанцию от 1 до 50 км.')
      return
    }
    setValidationError(null)
    generate(start, distanceKm * 1000)
  }

  return (
    <main className="app">
      <header className="toolbar">
        <div>
          <h1>RunLoop</h1>
          <p>Выберите стартовую точку на карте или определите своё местоположение.</p>
        </div>
        <form className="controls" onSubmit={submit} noValidate>
          <button type="button" disabled={isLocating} onClick={locateStart}>
            {isLocating ? 'Определяем…' : 'Моё местоположение'}
          </button>
          <label htmlFor="distance">Дистанция, км</label>
          <input
            id="distance"
            type="number"
            min="1"
            max="50"
            step="any"
            value={distance}
            onChange={(event) => {
              clearRoute()
              setValidationError(null)
              setDistance(event.target.value)
            }}
          />
          <button type="submit" disabled={isGenerating}>
            {isGenerating ? 'Строим маршрут…' : 'Построить маршрут'}
          </button>
        </form>
        {locationError && <p className="error" role="alert">{locationError}</p>}
        {validationError && <p className="error" role="alert">{validationError}</p>}
        {routeError && <p className="error" role="alert">{routeError.message}</p>}
        <p aria-live="polite">{start ? 'Стартовая точка выбрана.' : 'Стартовая точка ещё не выбрана.'}</p>
        <p aria-live="polite">
          {isGenerating ? 'Строим маршрут…' : route ? `Длина маршрута: ${(route.distanceMeters / 1000).toFixed(2)} км` : ''}
        </p>
        {alternatives.length > 0 && (
          <div className="alternatives" aria-label="Варианты маршрута">
            <span>Другие варианты:</span>
            {alternatives.map((alternative) => (
              <button
                key={alternative.seed}
                type="button"
                onClick={() => selectRoute(alternative.seed)}
              >
                {(alternative.distanceMeters / 1000).toFixed(2)} км
              </button>
            ))}
          </div>
        )}
      </header>
      <div className="map-wrapper">
        <RouteMap position={position} start={start} route={route} onStartChange={selectStart} />
      </div>
    </main>
  )
}
