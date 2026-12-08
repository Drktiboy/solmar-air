import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { api, ApiError } from '../api/client';
import type { FlightWithSeats, SeatInfo, HoldSeatResponse } from '../types';

const POLL_INTERVAL = 3000;

const CABIN_LAYOUT = { left: ['A', 'B', 'C'], right: ['D', 'E', 'F'] };
const TOTAL_ROWS = 20;
const WING_START_ROW = 8;
const WING_END_ROW = 13;

function getSeatPosition(seatCode: string): { row: number; col: string; position: 'window' | 'center' | 'aisle' } {
  const match = seatCode.match(/^(\d+)([A-F])$/);
  if (!match) return { row: 0, col: '', position: 'center' };
  const row = parseInt(match[1], 10);
  const col = match[2];
  let position: 'window' | 'center' | 'aisle' = 'center';
  if (col === 'A' || col === 'F') position = 'window';
  else if (col === 'C' || col === 'D') position = 'aisle';
  return { row, col, position };
}

export function SeatMap() {
  const navigate = useNavigate();
  const {
    currentFlight,
    selectedSeat,
    setSelectedSeat,
    passengerData,
    holdData,
    setHoldData,
    isOnline,
    addUserPnr,
  } = useAppContext();

  const [flightData, setFlightData] = useState<FlightWithSeats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [holdResponse, setHoldResponse] = useState<HoldSeatResponse | null>(null);
  const [holdError, setHoldError] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [pollingActive, setPollingActive] = useState(false);
  const [hoveredSeat, setHoveredSeat] = useState<string | null>(null);

  const pollTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdExpiryRef = useRef<number | null>(null);

  const fetchSeats = useCallback(async () => {
    if (!currentFlight) return;
    try {
      const data = await api.getFlightWithSeats(currentFlight.id);
      setFlightData(data);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError('Vuelo no encontrado');
      } else if (!(err instanceof ApiError)) {
        setError('Error al cargar mapa de asientos');
      }
    } finally {
      setLoading(false);
    }
  }, [currentFlight]);

  useEffect(() => {
    if (currentFlight) {
      fetchSeats();
      setPollingActive(true);
    } else {
      setPollingActive(false);
    }

    return () => {
      setPollingActive(false);
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [currentFlight, fetchSeats]);

  useEffect(() => {
    if (!pollingActive) return;

    pollTimerRef.current = window.setInterval(() => {
      fetchSeats();
    }, POLL_INTERVAL);

    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    };
  }, [pollingActive, fetchSeats]);

  useEffect(() => {
    if (holdData && currentFlight) {
      const expiresAt = new Date(holdData.expiresAt).getTime();
      holdExpiryRef.current = expiresAt;

      const updateTimer = () => {
        const now = Date.now();
        const remaining = Math.max(0, Math.ceil((expiresAt - now) / 1000));
        if (remaining <= 0) {
          setHoldData(null);
          setSelectedSeat(null);
          setHoldResponse(null);
          setShowPaymentModal(false);
          if (holdTimerRef.current) {
            clearInterval(holdTimerRef.current);
            holdTimerRef.current = null;
          }
        }
      };

      updateTimer();
      holdTimerRef.current = window.setInterval(updateTimer, 1000);

      return () => {
        if (holdTimerRef.current) {
          clearInterval(holdTimerRef.current);
          holdTimerRef.current = null;
        }
      };
    }
  }, [holdData, currentFlight, setHoldData, setSelectedSeat]);

  const getHoldTimeRemaining = (): number => {
    if (!holdExpiryRef.current) return 0;
    return Math.max(0, Math.ceil((holdExpiryRef.current - Date.now()) / 1000));
  };

  function formatHoldTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  function handleSeatClick(seat: SeatInfo) {
    if (seat.state === 'CONFIRMED' || seat.state === 'HELD') {
      return;
    }
    setSelectedSeat(seat.seatCode === selectedSeat ? null : seat.seatCode);
  }

  async function handleHoldSeat() {
    if (!currentFlight || !selectedSeat) return;

    if (!passengerData.name || !passengerData.email) {
      setHoldError('Nombre y email son obligatorios');
      return;
    }

    setHoldError(null);
    try {
      const response = await api.holdSeat(currentFlight.id, {
        seatCode: selectedSeat,
        passengerName: passengerData.name,
        passengerEmail: passengerData.email,
        passengerPhone: passengerData.phone || undefined,
      });
      setHoldResponse(response);
      setHoldData({
        holdToken: response.holdToken,
        flightId: currentFlight.id,
        seatCode: selectedSeat,
        passengerName: passengerData.name,
        passengerEmail: passengerData.email,
        passengerPhone: passengerData.phone,
        expiresAt: response.expiresAt,
        timestamp: Date.now(),
      });
      setShowPaymentModal(true);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setHoldError('Este asiento ya no está disponible. El mapa se actualizará en breve.');
          fetchSeats();
        } else {
          setHoldError(err.message);
        }
      } else {
        setHoldError('Error al apartar el asiento');
      }
    }
  }

  async function handleConfirmBooking() {
    if (!holdResponse || !currentFlight || !selectedSeat) return;

    try {
      const booking = await api.createBooking({
        holdToken: holdResponse.holdToken,
        passengerName: passengerData.name,
        passengerEmail: passengerData.email,
        passengerPhone: passengerData.phone || undefined,
      });
      setHoldData(null);
      setHoldResponse(null);
      setShowPaymentModal(false);
      setSelectedSeat(null);
      // Add PNR to user's list for "Mis Reservaciones"
      addUserPnr(booking.pnr);
      // Navigate using React Router (client-side)
      navigate(`/boarding-pass/${booking.pnr}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        if (!isOnline) {
          alert('Sin conexión. La reserva se intentará automáticamente al reconectar.');
        } else {
          alert('El asiento ya no está disponible. Por favor selecciona otro.');
          fetchSeats();
        }
      } else {
        alert('Error al confirmar la reserva: ' + (err instanceof Error ? err.message : 'Error desconocido'));
      }
    }
  }

  function closePaymentModal() {
    setShowPaymentModal(false);
    setHoldResponse(null);
  }

  if (!currentFlight) {
    return <div className="loading">Cargando vuelo...</div>;
  }

  const seats = flightData?.seats || [];
  const seatMap = new Map(seats.map(s => [s.seatCode, s]));

  function renderSeat(row: number, col: string) {
    const seatCode = `${row}${col}`;
    const seat = seatMap.get(seatCode);
    const isSelected = selectedSeat === seatCode;
    const state = seat?.state || 'AVAILABLE';
    const effectiveState = isSelected && state === 'AVAILABLE' ? 'SELECTED' : state;

    const stateClassMap: Record<string, string> = {
      AVAILABLE: 'available',
      SELECTED: 'selected',
      HELD: 'held',
      CONFIRMED: 'confirmed',
    };
    const stateClass = stateClassMap[effectiveState] || 'available';

    let className = `seat ${stateClass}`;
    if (isSelected && state === 'AVAILABLE') className += ' selected';

    const { position } = getSeatPosition(seatCode);

    const handleClick = () => {
      if (seat) handleSeatClick(seat);
    };

    const handleMouseEnter = () => {
      if (state === 'AVAILABLE') setHoveredSeat(seatCode);
    };

    const handleMouseLeave = () => {
      setHoveredSeat(null);
    };

    return (
      <button
        key={seatCode}
        type="button"
        className={className}
        onClick={handleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        disabled={state === 'CONFIRMED' || state === 'HELD'}
        aria-label={getSeatAriaLabel(seatCode, effectiveState)}
        title={getSeatTooltip(seat, effectiveState)}
        data-seat-position={position}
      >
        <span className="seat-label">{seatCode}</span>
        {hoveredSeat === seatCode && state === 'AVAILABLE' && (
          <span className="seat-position-tooltip">{getPositionLabel(position)}</span>
        )}
      </button>
    );
  }

  function getPositionLabel(position: 'window' | 'center' | 'aisle'): string {
    switch (position) {
      case 'window': return 'Ventana';
      case 'center': return 'Centro';
      case 'aisle': return 'Pasillo';
    }
  }

  function getSeatAriaLabel(seatCode: string, state: SeatInfo['state']): string {
    const labels: Record<SeatInfo['state'], string> = {
      AVAILABLE: `Asiento ${seatCode}, disponible`,
      SELECTED: `Asiento ${seatCode}, seleccionado`,
      HELD: `Asiento ${seatCode}, apartado por otro pasajero`,
      CONFIRMED: `Asiento ${seatCode}, ocupado`,
    };
    return labels[state];
  }

  function getSeatTooltip(seat: SeatInfo | undefined, state: SeatInfo['state']): string {
    if (state === 'HELD' && seat?.expiresAt) {
      const remaining = Math.max(0, Math.ceil((new Date(seat.expiresAt).getTime() - Date.now()) / 1000));
      return `Apartado por otro pasajero (${formatHoldTime(remaining)} restantes)`;
    }
    if (state === 'CONFIRMED' && seat?.pnr) {
      return `Ocupado - PNR: ${seat.pnr}`;
    }
    return state === 'AVAILABLE' ? 'Disponible' : state;
  }

  const rows = Array.from({ length: TOTAL_ROWS }, (_, i) => i + 1);

  return (
    <div className="page seat-map-page">
      <header className="seat-map-header">
        <div className="seat-map-route">
          <div className="seat-map-codes">
            <div className="seat-map-origin">
              <span className="seat-map-code">{currentFlight.originCode}</span>
              <span className="seat-map-city">{currentFlight.origin}</span>
            </div>
            <svg className="seat-map-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="24" height="24">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
            <div className="seat-map-dest">
              <span className="seat-map-code">{currentFlight.destCode}</span>
              <span className="seat-map-city">{currentFlight.destination}</span>
            </div>
          </div>
          <div className="seat-map-meta">
            <span className="seat-map-airline">{currentFlight.airline} {currentFlight.flightNumber}</span>
            <span>{new Date(currentFlight.departureTime).toLocaleString('es-MX')}</span>
          </div>
        </div>
        <button
          type="button"
          className="btn btn-ghost seat-map-back-btn"
          onClick={() => navigate('/')}
        >
          ← Volver a resultados
        </button>
      </header>

      {error && <div className="alert alert-error">{error}</div>}

      {holdError && (
        <div className="alert alert-error hold-error" role="alert">
          {holdError}
        </div>
      )}

      {!loading && flightData && (
        <>
          <div className="cabin-legend" aria-label="Leyenda de estados de asientos">
            <div className="legend-item"><span className="legend-color available"></span>Disponible</div>
            <div className="legend-item"><span className="legend-color selected"></span>Tu selección</div>
            <div className="legend-item"><span className="legend-color held"></span>Apartado por otro</div>
            <div className="legend-item"><span className="legend-color confirmed"></span>Ocupado</div>
          </div>

          <div className="seat-map-layout">
            {/* Aircraft Fuselage - Left Side */}
            <div className="aircraft-fuselage-wrapper" role="img" aria-label="Mapa de cabina del avión">
              {/* Cockpit / Front of aircraft */}
              <div className="aircraft-nose" aria-hidden="true">
                <div className="cockpit-indicator">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M12 2L3 7v10l9 5 9-5V7L12 2z" />
                    <path d="M12 7v10" />
                    <path d="M8 11h8" />
                    <path d="M8 15h8" />
                  </svg>
                  <span>Cabina de pilotos</span>
                </div>
              </div>

              {/* Main cabin with wings */}
              <div className="aircraft-fuselage">
                {/* Left wing indicator */}
                <div className="wing-indicator left-wing" aria-hidden="true">
                  <svg viewBox="0 0 60 40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M2 38 L25 20 L2 2" stroke="var(--color-ocean)" strokeOpacity="0.6" />
                    <path d="M2 38 L20 22 L2 2" stroke="var(--color-teal)" strokeOpacity="0.4" />
                  </svg>
                  <span className="wing-label">ALA</span>
                </div>

                {/* Right wing indicator */}
                <div className="wing-indicator right-wing" aria-hidden="true">
                  <svg viewBox="0 0 60 40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M58 2 L35 20 L58 38" stroke="var(--color-ocean)" strokeOpacity="0.6" />
                    <path d="M58 2 L40 22 L58 38" stroke="var(--color-teal)" strokeOpacity="0.4" />
                  </svg>
                  <span className="wing-label">ALA</span>
                </div>

                {/* Cabin grid */}
                <div className="cabin-grid" style={{ gridTemplateColumns: `repeat(${CABIN_LAYOUT.left.length}, 1fr) 2fr repeat(${CABIN_LAYOUT.right.length}, 1fr)` }}>
                  {/* Column headers */}
                  {CABIN_LAYOUT.left.map(col => (
                    <div key={col} className="seat-column-header">{col}</div>
                  ))}
                  <div className="aisle-header">Pasillo</div>
                  {CABIN_LAYOUT.right.map(col => (
                    <div key={col} className="seat-column-header">{col}</div>
                  ))}

                  {/* Rows with seat buttons */}
                  {rows.map(row => {
                    const isWingRow = row >= WING_START_ROW && row <= WING_END_ROW;
                    return (
                      <React.Fragment key={row}>
                        {CABIN_LAYOUT.left.map(col => renderSeat(row, col))}
                        <div key={`${row}-aisle`} className={`aisle ${isWingRow ? 'wing-section' : ''}`} aria-hidden="true">
                          <span className="row-number">{row}</span>
                        </div>
                        {CABIN_LAYOUT.right.map(col => renderSeat(row, col))}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Tail of aircraft */}
              <div className="aircraft-tail" aria-hidden="true">
                <div className="tail-indicator">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 3l18 9-18 9z" />
                  </svg>
                  <span>Cola</span>
                </div>
              </div>
            </div>

            {/* Selection Summary Panel - Desktop Sidebar / Mobile Bottom Bar */}
            <aside className="selection-panel" aria-label="Resumen de selección">
              {selectedSeat ? (
                <>
                  <h3 className="panel-title">Resumen de tu selección</h3>
                  <div className="panel-content">
                    <div className="summary-row">
                      <span className="summary-label">Asiento</span>
                      <span className="summary-value seat-code">{selectedSeat}</span>
                    </div>
                    <div className="summary-row">
                      <span className="summary-label">Posición</span>
                      <span className="summary-value">{getPositionLabel(getSeatPosition(selectedSeat).position)}</span>
                    </div>
                    <div className="summary-row">
                      <span className="summary-label">Fila</span>
                      <span className="summary-value">{getSeatPosition(selectedSeat).row}</span>
                    </div>
                    <div className="summary-row price-row">
                      <span className="summary-label">Precio</span>
                      <span className="summary-value price-value">
                        {new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(currentFlight.basePrice)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-block panel-action"
                    onClick={handleHoldSeat}
                    disabled={!passengerData.name || !passengerData.email}
                  >
                    Apartar asiento (5:00 min)
                  </button>
                  {!passengerData.name || !passengerData.email ? (
                    <p className="form-hint">Completa tu nombre y email en el formulario de pasajero</p>
                  ) : null}
                </>
              ) : (
                <div className="panel-empty">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <path d="M6 6V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v2" />
                    <path d="M10 18h4" />
                    <path d="M12 14v4" />
                  </svg>
                  <p>Selecciona un asiento disponible para continuar</p>
                </div>
              )}
            </aside>
          </div>
        </>
      )}

      {loading && <div className="loading-full">Cargando mapa de asientos...</div>}

      {showPaymentModal && holdResponse && (
        <PaymentModal
          flight={currentFlight}
          seatCode={selectedSeat!}
          passengerData={passengerData}
          timeRemaining={getHoldTimeRemaining()}
          onConfirm={handleConfirmBooking}
          onCancel={closePaymentModal}
          isOnline={isOnline}
        />
      )}
    </div>
  );
}

function PaymentModal({
  flight,
  seatCode,
  passengerData,
  timeRemaining,
  onConfirm,
  onCancel,
  isOnline,
}: {
  flight: { airline: string; flightNumber: string; origin: string; destination: string; departureTime: string; basePrice: number };
  seatCode: string;
  passengerData: { name: string; email: string; phone: string };
  timeRemaining: number;
  onConfirm: () => void;
  onCancel: () => void;
  isOnline: boolean;
}) {
  const mins = Math.floor(timeRemaining / 60);
  const secs = timeRemaining % 60;
  const isExpiring = timeRemaining <= 30;

  return (
    <div className="modal-overlay" onClick={onCancel} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal" onClick={e => e.stopPropagation()}>
        <header className="modal-header">
          <h2 id="modal-title">Completar compra</h2>
          <button type="button" className="modal-close" onClick={onCancel} aria-label="Cerrar">×</button>
        </header>
        <div className="modal-body">
          <div className={`hold-timer ${isExpiring ? 'expiring' : ''}`}>
            <span className="timer-label">Tiempo restante:</span>
            <span className="timer-value" aria-live="polite">{mins}:{secs.toString().padStart(2, '0')}</span>
          </div>

          <div className="booking-summary">
            <h3>Resumen de la reserva</h3>
            <div className="summary-row"><span>Vuelo</span><span>{flight.airline} {flight.flightNumber}</span></div>
            <div className="summary-row"><span>Ruta</span><span>{flight.origin} → {flight.destination}</span></div>
            <div className="summary-row"><span>Salida</span><span>{new Date(flight.departureTime).toLocaleString('es-MX')}</span></div>
            <div className="summary-row"><span>Asiento</span><span>{seatCode}</span></div>
            <div className="summary-row"><span>Pasajero</span><span>{passengerData.name}</span></div>
            <div className="summary-row total"><span>Total</span><span>{new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(flight.basePrice)}</span></div>
          </div>

          {!isOnline && (
            <div className="offline-banner" role="alert">
              <span className="offline-icon">⚠</span>
              <span>Sin conexión a internet. La compra se procesará automáticamente al reconectar.</span>
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={timeRemaining <= 0}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" onClick={onConfirm} disabled={timeRemaining <= 0}>
              Confirmar compra
            </button>
          </div>

          <p className="modal-hint">
            Tu asiento está apartado por 5 minutos. Si el temporizador llega a 0, el asiento se liberará.
          </p>
        </div>
      </div>
    </div>
  );
}