import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import type { Flight, SearchFilters } from '../types';

export function FlightSearch() {
  const navigate = useNavigate();
  const [allFlights, setAllFlights] = useState<Flight[]>([]);
  const [flights, setFlights] = useState<Flight[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<SearchFilters>({
    origin: '',
    destination: '',
    date: '',
  });

  // Initialize filters from URL params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const origin = params.get('origin');
    const destination = params.get('destination');
    const date = params.get('date');
    if (origin || destination || date) {
      setFilters({ origin: origin || '', destination: destination || '', date: date || '' });
    }
  }, []);

  useEffect(() => {
    searchFlights();
  }, []);

  const searchFlights = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const results = await api.searchFlights(filters);
      setAllFlights(results);
      setFlights(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search flights');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Client-side filtering for when user clicks on destination cards
  useEffect(() => {
    let filtered = allFlights;
    if (filters.origin) {
      filtered = filtered.filter(f => f.originCode === filters.origin);
    }
    if (filters.destination) {
      filtered = filtered.filter(f => f.destCode === filters.destination);
    }
    if (filters.date) {
      const filterDate = new Date(filters.date);
      filtered = filtered.filter(f => {
        const flightDate = new Date(f.departureTime);
        return flightDate.toDateString() === filterDate.toDateString();
      });
    }
    setFlights(filtered);
  }, [filters, allFlights]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    // Update URL with filters
    const params = new URLSearchParams();
    if (filters.origin) params.set('origin', filters.origin);
    if (filters.destination) params.set('destination', filters.destination);
    if (filters.date) params.set('date', filters.date);
    window.history.replaceState({}, '', `/?${params.toString()}`);
    searchFlights();
  }

  function handleFilterChange(key: keyof SearchFilters, value: string) {
    setFilters(prev => ({ ...prev, [key]: value }));
  }

  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }

  function formatPrice(price: number): string {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
    }).format(price);
  }

  function selectFlight(flight: Flight) {
    navigate(`/flights/${flight.id}/seats`);
  }

  return (
    <main className="page flight-search-page">
      <header className="page-header">
        <h1>Buscar Vuelos</h1>
        <p className="subtitle">Encuentra tu próximo destino</p>
      </header>

      <form onSubmit={handleSubmit} className="search-form" noValidate>
        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="origin">Origen</label>
            <input
              id="origin"
              type="text"
              placeholder="Código IATA (ej: MEX)"
              value={filters.origin}
              onChange={e => handleFilterChange('origin', e.target.value.toUpperCase())}
              maxLength={3}
            />
          </div>
          <div className="form-field">
            <label htmlFor="destination">Destino</label>
            <input
              id="destination"
              type="text"
              placeholder="Código IATA (ej: CUN)"
              value={filters.destination}
              onChange={e => handleFilterChange('destination', e.target.value.toUpperCase())}
              maxLength={3}
            />
          </div>
          <div className="form-field">
            <label htmlFor="date">Fecha de salida</label>
            <input
              id="date"
              type="date"
              value={filters.date}
              onChange={e => handleFilterChange('date', e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Buscando...' : 'Buscar vuelos'}
        </button>
      </form>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Trust Bar - Confianza y seguridad */}
      <div className="trust-bar" aria-label="Garantías de SolMar Air">
        <div className="trust-item">
          <svg className="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <path d="M3.27 6.96L12 12.01l8.73-5.05" />
            <path d="M12 22.08V12" />
            <path d="M12 12h.01" />
          </svg>
          <div className="trust-text">
            <span className="trust-title">Asiento garantizado</span>
            <span className="trust-desc">Cero sobreventa en tiempo real</span>
          </div>
        </div>
        <div className="trust-item">
          <svg className="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <div className="trust-text">
            <span className="trust-title">Bloqueo seguro 5 min</span>
            <span className="trust-desc">Protección durante tu pago</span>
          </div>
        </div>
        <div className="trust-item">
          <svg className="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <path d="M12 14v4M12 18h.01" />
          </svg>
          <div className="trust-text">
            <span className="trust-title">Respaldo offline</span>
            <span className="trust-desc">Recuperación automática de compra</span>
          </div>
        </div>
        <div className="trust-item">
          <svg className="trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
            <path d="M12 14v4M12 18h.01" />
          </svg>
          <div className="trust-text">
            <span className="trust-title">Pase digital inmediato</span>
            <span className="trust-desc">Código PNR y QR al instante</span>
          </div>
        </div>
      </div>

      <div className="results-header" style={{ marginBottom: 'var(--spacing-lg)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--spacing-md)' }}>
        <h2 className="results-title" style={{ margin: 0 }}>
          {filters.destination ? (
            <>
              Vuelos disponibles hacia {filters.destination}
            </>
          ) : filters.origin ? (
            <>
              Vuelos desde {filters.origin}
            </>
          ) : (
            'Todos los vuelos disponibles'
          )}
          {filters.date && <span className="results-date"> · {new Date(filters.date).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}</span>}
        </h2>
        <div className="results-count" aria-live="polite" style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
          {flights.length} vuelo{flights.length !== 1 ? 's' : ''} encontrado{flights.length !== 1 ? 's' : ''}
        </div>
      </div>

      <section className="results-section">
        {loading ? (
          <div className="loading">
            <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
            </svg>
            <span>Cargando vuelos...</span>
          </div>
        ) : flights.length === 0 ? (
          <div className="empty-state">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '16px', opacity: 0.3 }} aria-hidden="true">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            </svg>
            <p>No se encontraron vuelos con los filtros seleccionados.</p>
            <p style={{ fontSize: '0.875rem', marginTop: '8px' }}>Intenta ampliar tu búsqueda o cambiar las fechas.</p>
          </div>
        ) : (
          <div className="flights-grid" role="list">
            {flights.map(flight => (
              <article key={flight.id} className="flight-card" role="listitem">
                <div className="flight-card-header">
                  <div className="flight-airline">
                    <span className="flight-airline-name">{flight.airline}</span>
                    <span className="flight-number-badge">{flight.flightNumber}</span>
                  </div>
                  <div className="flight-price-header">{formatPrice(flight.basePrice)}</div>
                </div>
                <div className="flight-card-body">
                  <div className="flight-route">
                    <div className="route-point origin">
                      <span className="route-code">{flight.originCode}</span>
                      <span className="route-city">{flight.origin}</span>
                    </div>
                    <div className="route-line">
                      <span className="route-duration">{formatDuration(flight.duration)}</span>
                      <span className="route-direct-badge">Vuelo directo</span>
                    </div>
                    <div className="route-point destination">
                      <span className="route-code">{flight.destCode}</span>
                      <span className="route-city">{flight.destination}</span>
                    </div>
                  </div>
                  <div className="flight-details">
                    <div className="detail">
                      <span className="detail-label">Salida</span>
                      <span className="detail-value">{formatDate(flight.departureTime)}</span>
                    </div>
                    <div className="detail">
                      <span className="detail-label">Duración</span>
                      <span className="detail-value">{formatDuration(flight.duration)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="flight-select-btn"
                    onClick={() => selectFlight(flight)}
                  >
                    Seleccionar asientos
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}