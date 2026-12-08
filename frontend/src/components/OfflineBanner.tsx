import { useAppContext } from '../context/AppContext';

export function OfflineBanner() {
  const { isOnline, offlineQueue, retryOfflineActions } = useAppContext();

  if (isOnline && offlineQueue.length === 0) {
    return null;
  }

  return (
    <div className={`offline-banner-global ${isOnline ? 'online' : 'offline'}`} role="status" aria-live="polite">
      <div className="banner-content">
        {isOnline ? (
          <>
            <span className="banner-icon">✓</span>
            <span>Conexión restaurada. Procesando {offlineQueue.length} acción{offlineQueue.length !== 1 ? 'es' : ''} pendiente{offlineQueue.length !== 1 ? 's' : ''}...</span>
            <button type="button" className="btn btn-sm btn-secondary" onClick={retryOfflineActions}>
              Reintentar ahora
            </button>
          </>
        ) : (
          <>
            <span className="banner-icon">⚠</span>
            <span>Sin conexión a internet. Tus cambios se guardarán localmente y se sincronizarán al reconectar.</span>
          </>
        )}
      </div>
    </div>
  );
}