import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { api, ApiError } from '../api/client';
import { generateQRCodeUrl, generateBoardingPassData } from '../utils/qrCode';
import type { BookingDetails } from '../types';

export function BoardingPass() {
  const { pnr } = useParams<{ pnr: string }>();
  const { setBookingData } = useAppContext();
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');

  useEffect(() => {
    if (pnr) loadBooking();
  }, [pnr]);

  if (!pnr) {
    return (
      <div className="page boarding-pass-page error">
        <div className="error-state">
          <h1>PNR no encontrado</h1>
          <p>El código PNR es requerido para mostrar el pase de abordar.</p>
          <a href="/pnr-lookup" className="btn btn-primary">Buscar por PNR</a>
        </div>
      </div>
    );
  }

  const pnrCode = pnr;

  async function loadBooking() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getBooking(pnrCode.toUpperCase());
      setBooking(data);
      setBookingData(data);
      const qrData = generateBoardingPassData({
        pnr: data.pnr,
        flightNumber: data.flight.flightNumber,
        airline: data.flight.airline,
        origin: data.flight.origin,
        destination: data.flight.destination,
        departureTime: data.flight.departureTime,
        seatCode: data.seatCode,
        passengerName: data.passengerName,
      });
      setQrCodeUrl(generateQRCodeUrl(qrData, 256));
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError('Reserva no encontrada. Verifica el código PNR.');
      } else {
        setError('Error al cargar el pase de abordar');
      }
    } finally {
      setLoading(false);
    }
  }

  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  function formatTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  }

  function downloadBoardingPass() {
    if (!booking) return;

    const content = `
PASE DE ABORDAR
================
Aerolínea: ${booking.flight.airline}
Vuelo: ${booking.flight.flightNumber}
PNR: ${booking.pnr}
Pasajero: ${booking.passengerName}
Asiento: ${booking.seatCode}
Origen: ${booking.flight.origin} (${booking.flight.originCode})
Destino: ${booking.flight.destination} (${booking.flight.destCode})
Salida: ${formatDate(booking.flight.departureTime)} ${formatTime(booking.flight.departureTime)}
Duración: ${formatDuration(booking.flight.duration)}
Estado: ${booking.status}
    `.trim();

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boarding-pass-${booking.pnr}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <div className="page boarding-pass-page loading">
        <div className="loading">Cargando pase de abordar...</div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="page boarding-pass-page error">
        <div className="error-state">
          <h1>No se encontró la reserva</h1>
          <p>{error || 'El código PNR no es válido'}</p>
          <a href="/pnr-lookup" className="btn btn-primary">Buscar otro PNR</a>
        </div>
      </div>
    );
  }

  return (
    <div className="page boarding-pass-page">
      <article className="boarding-pass" role="img" aria-label={`Pase de abordar para ${booking.passengerName}, vuelo ${booking.flight.flightNumber}`}>
        {/* Header with ocean blue background */}
        <header className="boarding-pass-header">
          <div className="airline-info">
            <span className="airline-name">{booking.flight.airline}</span>
            <span className="flight-number">{booking.flight.flightNumber}</span>
            <span className="class-badge">Clase Turista</span>
          </div>
          <div className="pnr-display">
            <span className="pnr-label">PNR</span>
            <span className="pnr-code">{booking.pnr}</span>
          </div>
        </header>

        {/* Email sent badge */}
        {booking.emailSent && (
          <div className="email-sent-badge" role="status" aria-live="polite">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v7" />
              <path d="M22 7l-10 10L2 7" />
            </svg>
            <span>Pase enviado a <strong>{booking.passengerEmail}</strong></span>
          </div>
        )}

        {/* Main content grid */}
        <div className="boarding-pass-body">
          <div className="details-grid">
            <div className="detail-field">
              <label>Pasajero: </label>
              <span>{booking.passengerName}</span>
            </div>
            <div className="detail-field">
              <label>Asiento: </label>
              <span className="seat-code">{booking.seatCode}</span>
            </div>
            <div className="detail-field">
              <label>Puerta: </label>
              <span className="gate-code">B4</span>
            </div>
            <div className="detail-field">
              <label>Fecha: </label>
              <span>{formatDate(booking.flight.departureTime)}</span>
            </div>
            <div className="detail-field">
              <label>Hora: </label>
              <span>{formatTime(booking.flight.departureTime)}</span>
            </div>
            <div className="detail-field status-field">
              <label>Estado: </label>
              <span className="status-inline">CONFIRMADO</span>
            </div>
          </div>

          {/* Route line with airplane icon */}
          <div className="route-section">
            <div className="route-line-container">
              <div className="route-point origin">
                <span className="route-code">{booking.flight.originCode}</span>
                <svg className="origin-plane-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="16" height="16">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  <path d="M3.27 6.96L12 12.01l8.73-5.05" />
                  <path d="M12 22.08V12" />
                </svg>
                <span className="route-city">{booking.flight.origin}</span>
              </div>
              <div className="route-connection">
                <span className="route-dashes" aria-hidden="true"></span>
                <svg className="route-plane" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" width="24" height="24">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  <path d="M3.27 6.96L12 12.01l8.73-5.05" />
                  <path d="M12 22.08V12" />
                </svg>
                <span className="route-dashes" aria-hidden="true"></span>
              </div>
              <div className="route-point destination">
                <span className="route-code">{booking.flight.destCode}</span>
                <span className="route-city">{booking.flight.destination}</span>
              </div>
            </div>
            <div className="route-duration">
              <span>{formatDuration(booking.flight.duration)}</span>
            </div>
          </div>

          {/* Tear-off line with semicircular notches */}
          <div className="tear-off-line" aria-hidden="true">
            <div className="tear-notch left"></div>
            <div className="tear-dots" aria-hidden="true"></div>
            <div className="tear-notch right"></div>
          </div>

          {/* QR Code section */}
          <div className="qr-section">
            <div className="qr-code" aria-label="Código QR del pase de abordar">
              <img src={qrCodeUrl} alt="QR Code" width="128" height="128" />
            </div>
            <p className="qr-hint">Escanea en control de seguridad y puerta de embarque</p>
          </div>

          {/* Footer instructions */}
          <div className="boarding-pass-footer">
            <p>Presenta este pase junto con tu identificación oficial en el aeropuerto.</p>
            <p className="footer-note">Llega al menos 2 horas antes para vuelos nacionales, 3 horas para internacionales.</p>
          </div>
        </div>
      </article>

      <section className="actions-section">
        <button type="button" className="btn btn-primary btn-block" onClick={downloadBoardingPass}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Imprimir / Guardar PDF
        </button>
        <a href="/" className="btn btn-secondary btn-block">Volver al inicio</a>
      </section>
    </div>
  );
}