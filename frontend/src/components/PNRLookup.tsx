import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api/client';

export function PNRLookup() {
  const navigate = useNavigate();
  const [pnr, setPnr] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function normalizePNR(value: string): string {
    return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const normalized = normalizePNR(pnr);
    if (normalized.length !== 6) {
      setError('El PNR debe tener 6 caracteres alfanuméricos');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.getBooking(normalized);
      navigate(`/boarding-pass/${normalized}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        setError('No se encontró ninguna reserva con ese PNR');
      } else {
        setError('Error al buscar la reserva');
      }
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const normalized = normalizePNR(e.target.value);
    setPnr(normalized);
    if (normalized.length === 6) {
      handleSubmit(e as unknown as FormEvent);
    }
  }

  return (
    <main className="page pnr-lookup">
      <header className="page-header">
        <h1>Consultar Reserva</h1>
        <p className="subtitle">Ingresa tu código PNR de 6 caracteres</p>
      </header>

      <form onSubmit={handleSubmit} className="pnr-form" noValidate>
        <div className="pnr-input-wrapper">
          <label htmlFor="pnr" className="visually-hidden">Código PNR</label>
          <input
            id="pnr"
            type="text"
            placeholder="ABC123"
            value={pnr}
            onChange={handleChange}
            maxLength={6}
            autoComplete="off"
            autoFocus
            className="pnr-input"
            aria-describedby={error ? 'pnr-error' : undefined}
          />
        </div>

        {error && (
          <div id="pnr-error" className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={loading || pnr.length !== 6}>
          {loading ? 'Buscando...' : 'Consultar reserva'}
        </button>
      </form>

      <div className="pnr-info">
        <p>El PNR es un código de 6 caracteres (letras y números) que recibiste al confirmar tu compra.</p>
        <p>Ejemplo: <code>X7K9M2</code></p>
      </div>

      <a href="/" className="btn btn-ghost btn-block">Volver al inicio</a>
    </main>
  );
}