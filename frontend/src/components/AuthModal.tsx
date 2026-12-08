import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import { useAppContext } from '../context/AppContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SavedAccount {
  name: string;
  email: string;
  provider: 'google' | 'apple' | 'facebook' | 'email';
  avatar?: string;
}

const STORAGE_KEY_ACCOUNTS = 'solmar_saved_accounts';

function getSavedAccounts(): SavedAccount[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_ACCOUNTS);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveAccount(account: SavedAccount) {
  const accounts = getSavedAccounts();
  // Remove existing account with same email+provider
  const filtered = accounts.filter(a => !(a.email === account.email && a.provider === account.provider));
  filtered.unshift(account); // Add to front
  localStorage.setItem(STORAGE_KEY_ACCOUNTS, JSON.stringify(filtered.slice(0, 5))); // Keep max 5
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const { login } = useAppContext();
  const [activeTab, setActiveTab] = useState<'social' | 'email'>('social');
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [socialProvider, setSocialProvider] = useState<'google' | 'apple' | 'facebook' | null>(null);
  const [showAccountSelector, setShowAccountSelector] = useState(false);
  const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);

  // Load saved accounts on mount
  useEffect(() => {
    setSavedAccounts(getSavedAccounts());
  }, []);

  if (!isOpen) return null;

  function handleSocialLoginClick(provider: 'google' | 'apple' | 'facebook') {
    setSocialProvider(provider);
    setShowAccountSelector(true);
    setError(null);
  }

  function handleAccountSelect(account: SavedAccount) {
    login({ name: account.name, email: account.email, provider: account.provider, avatar: account.avatar || '' } as any);
    onClose();
    setShowAccountSelector(false);
    setSocialProvider(null);
  }

  function handleNewAccountSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!formData.name.trim() || !formData.email.trim()) {
      setError('Nombre y correo son obligatorios');
      return;
    }
    if (!formData.email.includes('@')) {
      setError('Ingresa un correo válido');
      return;
    }
    if (!socialProvider) return;

    const account: SavedAccount = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      provider: socialProvider,
    };
    saveAccount(account);
    setSavedAccounts(getSavedAccounts());
    login({ name: account.name, email: account.email, provider: account.provider, avatar: '' } as any);
    onClose();
    setShowAccountSelector(false);
    setSocialProvider(null);
    setFormData({ name: '', email: '' });
  }

  function handleEmailLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!formData.name.trim() || !formData.email.trim()) {
      setError('Nombre y correo son obligatorios');
      return;
    }
    if (!formData.email.includes('@')) {
      setError('Ingresa un correo válido');
      return;
    }
    setLoading(true);
    const account: SavedAccount = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      provider: 'email',
    };
    saveAccount(account);
    setSavedAccounts(getSavedAccounts());
    setTimeout(() => {
      login({ name: account.name, email: account.email, provider: 'email', avatar: '' } as any);
      onClose();
      setLoading(false);
      setFormData({ name: '', email: '' });
    }, 500);
  }

  function handleInputChange(e: ChangeEvent<HTMLInputElement>) {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError(null);
  }

  function getProviderIcon(provider: 'google' | 'apple' | 'facebook') {
    switch (provider) {
      case 'google':
        return (
          <svg className="social-login-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
        );
      case 'apple':
        return (
          <svg className="social-login-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17.05 20.577c-.794.327-1.595.514-2.403.514-2.07 0-3.816-1.328-4.415-3.157-.127-.384-.383-.733-.618-1.01l.329-1.826c.156.173.33.333.512.493.531.466 1.395.833 2.28.833.68 0 1.177-.189 1.52-.435l1.555 3.36c-.453.336-.962.546-1.52.546-.99 0-1.73-.398-2.072-1.028l-.001-.01v-.004c-.23-.408-.346-.872-.346-1.39 0-1.298 1.107-2.36 2.474-2.36 1.02 0 1.842.47 2.347 1.073.06.07.12.128.182.18l1.573-3.35c-.525-.432-1.29-.693-2.167-.693-1.836 0-3.315 1.168-3.92 2.837-.058.165-.118.338-.174.504-.063.2-.11.41-.11.632 0 .69.15 1.17.37 1.532.156.26.346.533.552.825.42.597 1.348 1.165 2.51 1.165 2.625 0 4.137-1.794 4.137-4.12 0-.784-.198-1.45-.477-2.02l-1.61 3.414c.567.674.912 1.48.912 2.34 0 3.41-2.956 5.427-6.012 5.427zm-1.268-4.41c-.58 0-1.042-.34-1.13-.81l.012-.047c-.004-.25-.027-.5-.027-.75 0-.702.42-1.077.94-1.077.244 0 .58.1 1.03.305l-1.11 2.36c-.393.17-.65.436-.65.752 0 .49.38.727.82.727.22 0 .48-.04.77-.17l-1.37 2.94zM12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2z" />
          </svg>
        );
      case 'facebook':
        return (
          <svg className="social-login-icon" viewBox="0 0 24 24" fill="#1877F2" aria-hidden="true">
            <path d="M24 12.073c0-6.627-5.373-12-12-12S0 5.446 0 12.073c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
        );
    }
  }

  function getProviderName(provider: 'google' | 'apple' | 'facebook' | 'email') {
    switch (provider) {
      case 'google': return 'Google';
      case 'apple': return 'Apple';
      case 'facebook': return 'Facebook';
      case 'email': return 'Correo electrónico';
    }
  }

  function getProviderClass(provider: 'google' | 'apple' | 'facebook') {
    return `social-login-btn ${provider}`;
  }

  // Main Social Login Panel
  if (!showAccountSelector) {
    return (
      <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
        <div className="modal auth-modal" onClick={e => e.stopPropagation()}>
          <header className="modal-header">
            <h2 id="auth-modal-title">Iniciar sesión en SolMar Air</h2>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar">×</button>
          </header>
          <div className="modal-body">
            <div className="auth-tabs" role="tablist">
              <button
                role="tab"
                className={`auth-tab ${activeTab === 'social' ? 'active' : ''}`}
                onClick={() => setActiveTab('social')}
                aria-selected={activeTab === 'social'}
              >
                Redes sociales
              </button>
              <button
                role="tab"
                className={`auth-tab ${activeTab === 'email' ? 'active' : ''}`}
                onClick={() => setActiveTab('email')}
                aria-selected={activeTab === 'email'}
              >
                Correo electrónico
              </button>
            </div>

            <div className={`auth-panel ${activeTab === 'social' ? 'active' : ''}`} role="tabpanel">
              <div style={{ display: 'grid', gap: '8px' }}>
                <button
                  type="button"
                  className={getProviderClass('google')}
                  onClick={() => handleSocialLoginClick('google')}
                  disabled={loading}
                >
                  {getProviderIcon('google')}
                  <span>Continuar con Google</span>
                </button>

                <button
                  type="button"
                  className={getProviderClass('apple')}
                  onClick={() => handleSocialLoginClick('apple')}
                  disabled={loading}
                >
                  {getProviderIcon('apple')}
                  <span>Continuar con Apple</span>
                </button>

                <button
                  type="button"
                  className={getProviderClass('facebook')}
                  onClick={() => handleSocialLoginClick('facebook')}
                  disabled={loading}
                >
                  {getProviderIcon('facebook')}
                  <span>Continuar con Facebook</span>
                </button>
              </div>
            </div>

            <div className={`auth-panel ${activeTab === 'email' ? 'active' : ''}`} role="tabpanel">
              <form onSubmit={handleEmailLogin} className="auth-form" noValidate>
                <div className="auth-form-field">
                  <label htmlFor="auth-name" className="auth-form-label">Nombre completo</label>
                  <input
                    id="auth-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Tu nombre"
                    className="auth-form-input"
                    autoComplete="name"
                    required
                    disabled={loading}
                  />
                </div>
                <div className="auth-form-field">
                  <label htmlFor="auth-email" className="auth-form-label">Correo electrónico</label>
                  <input
                    id="auth-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="tu@correo.com"
                    className="auth-form-input"
                    autoComplete="email"
                    required
                    disabled={loading}
                  />
                </div>
                {error && (
                  <div className="alert alert-error" role="alert" style={{ fontSize: '0.875rem', padding: '12px 16px' }}>
                    {error}
                  </div>
                )}
                <button type="submit" className="auth-submit-btn" disabled={loading}>
                  {loading ? 'Iniciando sesión...' : 'Acceder con correo'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Account Selector Panel (shown after clicking a social provider)
  const providerAccounts = savedAccounts.filter(a => a.provider === socialProvider);
  const otherAccounts = savedAccounts.filter(a => a.provider !== socialProvider);

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="modal auth-modal" onClick={e => e.stopPropagation()}>
        <header className="modal-header">
          <h2 id="auth-modal-title">Acceder con {getProviderName(socialProvider!)}</h2>
          <button type="button" className="modal-close" onClick={() => { setShowAccountSelector(false); setSocialProvider(null); }} aria-label="Volver">×</button>
        </header>
        <div className="modal-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px', padding: '12px', background: 'var(--color-sand-light)', borderRadius: 'var(--radius-md)' }}>
            {getProviderIcon(socialProvider!)}
            <div>
              <p style={{ fontWeight: 600, margin: 0 }}>Selecciona una cuenta</p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-muted)', margin: '4px 0 0' }}>Elige una cuenta guardada o añade una nueva</p>
            </div>
          </div>

          {/* Saved accounts for this provider */}
          {providerAccounts.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-muted)', margin: '0 0 8px' }}>
                Cuentas de {getProviderName(socialProvider!)}
              </h3>
              <div style={{ display: 'grid', gap: '8px' }}>
                {providerAccounts.map((account, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="account-selector-btn"
                    onClick={() => handleAccountSelect(account)}
                    disabled={loading}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      width: '100%',
                      padding: '12px 16px',
                      fontFamily: 'inherit',
                      fontSize: '0.9375rem',
                      fontWeight: 500,
                      color: 'var(--color-text-primary)',
                      backgroundColor: 'var(--color-white)',
                      border: '1px solid var(--color-border-soft)',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--color-ocean)'; e.currentTarget.style.backgroundColor = 'var(--color-ocean-bg)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--color-border-soft)'; e.currentTarget.style.backgroundColor = 'var(--color-white)'; }}
                  >
                    <div className="user-avatar" style={{ width: 40, height: 40, fontSize: '0.875rem' }}>{account.avatar || account.name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{account.name}</p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{account.email}</p>
                    </div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Other saved accounts */}
          {otherAccounts.length > 0 && (
            <div style={{ marginBottom: '16px' }}>
              <h3 style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--color-text-muted)', margin: '0 0 8px' }}>
                Otras cuentas guardadas
              </h3>
              <div style={{ display: 'grid', gap: '8px' }}>
                {otherAccounts.map((account, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="account-selector-btn"
                    onClick={() => handleAccountSelect(account)}
                    disabled={loading}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      width: '100%',
                      padding: '12px 16px',
                      fontFamily: 'inherit',
                      fontSize: '0.9375rem',
                      fontWeight: 500,
                      color: 'var(--color-text-primary)',
                      backgroundColor: 'var(--color-white)',
                      border: '1px solid var(--color-border-soft)',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      transition: 'all var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--color-ocean)'; e.currentTarget.style.backgroundColor = 'var(--color-ocean-bg)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--color-border-soft)'; e.currentTarget.style.backgroundColor = 'var(--color-white)'; }}
                  >
                    <div className="user-avatar" style={{ width: 40, height: 40, fontSize: '0.875rem', opacity: 0.7 }}>{account.avatar || account.name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2)}</div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{account.name}</p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.8125rem', color: 'var(--color-text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{account.email} · {getProviderName(account.provider)}</p>
                    </div>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Add new account form */}
          <div className="auth-divider">
            <span>O usa otra cuenta</span>
          </div>
          <form onSubmit={handleNewAccountSubmit} className="auth-form" noValidate>
            <div className="auth-form-field">
              <label htmlFor="auth-name" className="auth-form-label">Nombre completo</label>
              <input
                id="auth-name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="Tu nombre completo"
                className="auth-form-input"
                autoComplete="name"
                required
                disabled={loading}
                autoFocus
              />
            </div>
            <div className="auth-form-field">
              <label htmlFor="auth-email" className="auth-form-label">Correo electrónico</label>
              <input
                id="auth-email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="tu@correo.com"
                className="auth-form-input"
                autoComplete="email"
                required
                disabled={loading}
              />
            </div>
            {error && (
              <div className="alert alert-error" role="alert" style={{ fontSize: '0.875rem', padding: '12px 16px' }}>
                {error}
              </div>
            )}
            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? 'Iniciando sesión...' : `Continuar con ${getProviderName(socialProvider!)}`}
            </button>
          </form>

          <button
            type="button"
            className="btn btn-ghost btn-block"
            style={{ marginTop: '12px' }}
            onClick={() => { setShowAccountSelector(false); setSocialProvider(null); setFormData({ name: '', email: '' }); setError(null); }}
            disabled={loading}
          >
            Volver a opciones de acceso
          </button>
        </div>
      </div>
    </div>
  );
}