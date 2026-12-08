import { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useParams, Link } from 'react-router-dom';
import { AppProvider, useAppContext } from './context/AppContext';
import { AuthModalProvider, useAuthModal } from './context/AuthModalContext';
import { FlightSearch } from './components/FlightSearch';
import { SeatMap } from './components/SeatMap';
import { BoardingPass } from './components/BoardingPass';
import { PNRLookup } from './components/PNRLookup';
import { OfflineBanner } from './components/OfflineBanner';
import { AuthModal } from './components/AuthModal';
import { api } from './api/client';
import type { Flight, SearchFilters, BookingDetails } from './types';
import './App.css';

// ========================================
// Navbar Component
// ========================================

function Navbar() {
  const { user, logout } = useAppContext();
  const { open: openAuthModal } = useAuthModal();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  // Click outside to close user menu
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    if (userMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [userMenuOpen]);

  const navLinks = [
    { path: '/', label: 'Vuelos', icon: FlightIcon },
    { path: '/destinos', label: 'Destinos de Verano', icon: MapIcon },
    { path: '/mis-reservas', label: 'Mis Reservaciones', icon: TicketIcon },
  ];

  const handleNavClick = (path: string) => {
    navigate(path);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
  };

  const handleSwitchAccount = () => {
    setUserMenuOpen(false);
    openAuthModal();
  };

  const handleLogout = () => {
    setUserMenuOpen(false);
    logout();
  };

  return (
    <>
      <nav className={`navbar ${scrolled ? 'scrolled' : ''}`} role="navigation" aria-label="Navegación principal">
        <div className="navbar-inner">
          <Link to="/" className="navbar-brand" aria-label="SolMar Air - Inicio">
            <div className="navbar-logo" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <path d="M3.27 6.96L12 12.01l8.73-5.05" />
                <path d="M12 22.08V12" />
              </svg>
            </div>
            <span className="navbar-title">SolMar Air</span>
          </Link>

          <div className="navbar-nav" role="menubar">
            {navLinks.map(({ path, label, icon: Icon }) => (
              <Link
                key={path}
                to={path}
                className={`nav-link ${location.pathname === path || (path !== '/' && location.pathname.startsWith(path)) ? 'active' : ''}`}
                role="menuitem"
                onClick={() => handleNavClick(path)}
              >
                <Icon className="nav-link-icon" aria-hidden="true" />
                {label}
              </Link>
            ))}
          </div>

          <div className="navbar-actions">
            {user ? (
              <div className="user-menu" role="menu" aria-label="Menú de usuario" ref={userMenuRef}>
                <button
                  className="user-menu-trigger"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="true"
                  aria-label={`Cuenta de ${user.name}`}
                >
                  <div className="user-avatar" aria-hidden="true">{user.avatar}</div>
                  <span className="user-name">{user.name}</span>
                  <svg className="user-menu-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
                <div className={`user-menu-dropdown ${userMenuOpen ? 'open' : ''}`} role="menu">
                  <div className="user-menu-header">
                    <p className="user-menu-name">{user.name}</p>
                    <p className="user-menu-email">{user.email}</p>
                  </div>
                  <div className="user-menu-actions">
                    <button className="user-menu-item" role="menuitem" onClick={handleSwitchAccount}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                        <circle cx="12" cy="7" r="4" />
                        <path d="M22 21H2" />
                        <path d="M21 21v-2a4 4 0 0 0-3-3.87" />
                        <path d="M3 21v-2a4 4 0 0 1 3-3.87" />
                      </svg>
                      Cambiar de cuenta
                    </button>
                    <button className="user-menu-item danger" role="menuitem" onClick={handleLogout}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button className="navbar-btn navbar-btn-primary" onClick={openAuthModal}>
                <svg className="navbar-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                Iniciar sesión
              </button>
            )}
            <button
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={mobileMenuOpen}
            >
              <svg className="mobile-menu-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {mobileMenuOpen ? (
                  <path d="M18 6L6 18M6 6l12 12" />
                ) : (
                  <>
                    <line x1="3" y1="12" x2="21" y2="12" />
                    <line x1="3" y1="6" y2="6" x2="21" />
                    <line x1="3" y1="18" x2="21" y2="18" />
                  </>
                )}
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <div className={`mobile-drawer-overlay ${mobileMenuOpen ? 'open' : ''}`} onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
      <aside className={`mobile-drawer ${mobileMenuOpen ? 'open' : ''}`} aria-label="Menú móvil">
        <div className="mobile-drawer-header">
          <h3 className="mobile-drawer-title">SolMar Air</h3>
          <button className="mobile-drawer-close" onClick={() => setMobileMenuOpen(false)} aria-label="Cerrar menú">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <nav className="mobile-drawer-nav" role="navigation">
          {navLinks.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={`mobile-nav-link ${location.pathname === path || (path !== '/' && location.pathname.startsWith(path)) ? 'active' : ''}`}
              onClick={() => setMobileMenuOpen(false)}
            >
              <Icon className="mobile-nav-link-icon" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mobile-drawer-divider" />
        <div className="mobile-drawer-user">
          {user ? (
            <>
              <div className="mobile-user-info">
                <div className="mobile-user-avatar" aria-hidden="true">{user.avatar}</div>
                <div className="mobile-user-details">
                  <p className="mobile-user-name">{user.name}</p>
                  <p className="mobile-user-email">{user.email}</p>
                </div>
              </div>
              <button className="mobile-drawer-btn mobile-drawer-btn-danger" onClick={logout}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Cerrar sesión
              </button>
            </>
          ) : (
            <button className="mobile-drawer-btn mobile-drawer-btn-primary" onClick={() => { setMobileMenuOpen(false); openAuthModal(); }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              Iniciar sesión
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

// Icons
function FlightIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <path d="M3.27 6.96L12 12.01l8.73-5.05" />
      <path d="M12 22.08V12" />
    </svg>
  );
}

function MapIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
      <line x1="9" y1="3" x2="9" y2="18" />
      <line x1="15" y1="6" x2="15" y2="21" />
    </svg>
  );
}

function TicketIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
      <path d="M8 7h9" />
      <path d="M8 11h10" />
      <path d="M8 15h7" />
      <rect x="3" y="5" width="7" height="16" rx="2" />
    </svg>
  );
}

// ========================================
// Auth Modal Wrapper
// ========================================

function AuthModalWrapper() {
  const { isOpen, close } = useAuthModal();
  return <AuthModal isOpen={isOpen} onClose={close} />;
}

// ========================================
// Hero Banner
// ========================================

function HeroBanner() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-bg" aria-hidden="true">
        <img
          className="hero-bg-image"
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=80"
          alt=""
        />
        <div className="hero-bg-overlay" />
      </div>
      <div className="hero-content">
        <span className="hero-badge">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
          Temporada de Verano 2026
        </span>
        <h1 id="hero-title" className="hero-title">
          Vuela hacia tu <em>próximo verano</em>
        </h1>
        <p className="hero-subtitle">
          Descubre las playas más hermosas de México con SolMar Air. Tarifas especiales, flexibilidad total y la calidez que nos caracteriza.
        </p>
        <div className="hero-search">
          <FlightSearchHero />
        </div>
      </div>
    </section>
  );
}

// ========================================
// Flight Search Hero (Inline in Hero) - Solo Vuelos
// ========================================

function FlightSearchHero() {
  const { searchFlights, searchForm, setSearchForm, searchLoading, searchError } = useFlightSearch();

  return (
    <div className="flight-search-hero">
      <form onSubmit={searchFlights} className="flight-search-form" noValidate>
        <div className="flight-search-field">
          <label htmlFor="hero-origin" className="flight-search-label">Origen</label>
          <div className="flight-search-input-wrapper">
            <input
              id="hero-origin"
              type="text"
              placeholder="Código IATA (ej: MEX)"
              value={searchForm.origin}
              onChange={e => setSearchForm(prev => ({ ...prev, origin: e.target.value.toUpperCase() }))}
              maxLength={3}
              className="flight-search-input"
              aria-describedby="origin-hint"
            />
            <svg className="flight-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            </svg>
          </div>
        </div>

        <div className="flight-search-field">
          <label htmlFor="hero-destination" className="flight-search-label">Destino</label>
          <div className="flight-search-input-wrapper">
            <input
              id="hero-destination"
              type="text"
              placeholder="Código IATA (ej: CUN)"
              value={searchForm.destination}
              onChange={e => setSearchForm(prev => ({ ...prev, destination: e.target.value.toUpperCase() }))}
              maxLength={3}
              className="flight-search-input"
              aria-describedby="dest-hint"
            />
            <svg className="flight-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10" />
              <path d="M12 6v6l4 2" />
            </svg>
          </div>
        </div>

        <div className="flight-search-field">
          <label htmlFor="hero-date" className="flight-search-label">Fecha de salida</label>
          <div className="flight-search-input-wrapper">
            <input
              id="hero-date"
              type="date"
              value={searchForm.date}
              onChange={e => setSearchForm(prev => ({ ...prev, date: e.target.value }))}
              min={new Date().toISOString().split('T')[0]}
              className="flight-search-input"
            />
            <svg className="flight-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
        </div>

        <button type="submit" className="flight-search-submit" disabled={searchLoading}>
          <svg className="flight-search-submit-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          {searchLoading ? 'Buscando...' : 'Buscar vuelos'}
        </button>
      </form>

      {searchError && (
        <div className="alert alert-error" role="alert" style={{ marginTop: '16px' }}>
          {searchError}
        </div>
      )}
    </div>
  );
}

function useFlightSearch() {
  const [searchForm, setSearchForm] = useState({ origin: '', destination: '', date: '' });
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const searchFlights = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setSearchLoading(true);
    setSearchError(null);
    try {
      const params = new URLSearchParams();
      if (searchForm.origin) params.append('origin', searchForm.origin);
      if (searchForm.destination) params.append('destination', searchForm.destination);
      if (searchForm.date) params.append('date', searchForm.date);

      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/flights?${params.toString()}`, {
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) throw new Error('Error al buscar vuelos');
      await response.json();
      // Navigate to results page (home with filters)
      window.location.href = '/?' + params.toString();
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Error al buscar vuelos');
    } finally {
      setSearchLoading(false);
    }
  }, [searchForm]);

  return { searchFlights, searchForm, setSearchForm, searchLoading, searchError };
}

// ========================================
// Destinations Section
// ========================================

const DESTINATIONS = [
  { code: 'CUN', name: 'Cancún', subtitle: 'Caribe Mexicano', image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=600&q=80', popular: true },
  { code: 'MID', name: 'Mérida', subtitle: 'Cultura y Cenotes', image: 'https://images.unsplash.com/photo-1589731774290-582056a6f9cb?w=600&q=80' },
  { code: 'GDL', name: 'Guadalajara', subtitle: 'Tierra del Tequila', image: 'https://images.unsplash.com/photo-1581317983683-16a60f7c08a2?w=600&q=80' },
  { code: 'MTY', name: 'Monterrey', subtitle: 'Montañas del Norte', image: 'https://images.unsplash.com/photo-1581591743937-2a9b8c1e0e1f?w=600&q=80' },
  { code: 'TIJ', name: 'Tijuana', subtitle: 'Puerta del Pacífico', image: 'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=600&q=80' },
  { code: 'MEX', name: 'Ciudad de México', subtitle: 'Capital Cultural', image: 'https://images.unsplash.com/photo-1565542968643-f53e8c9589a9?w=600&q=80' },
];

function DestinationsSection() {
  function handleDestinationClick(dest: typeof DESTINATIONS[0]) {
    // Set destination filter and search
    const params = new URLSearchParams();
    params.append('destination', dest.code);
    window.location.href = `/?${params.toString()}`;
  }

  return (
    <section className="destinations section" aria-labelledby="destinations-title">
      <div className="container">
        <header className="section-header">
          <h2 id="destinations-title" className="section-title">Destinos favoritos de temporada</h2>
          <p className="section-subtitle">Las playas y ciudades más buscadas para tus vacaciones de verano</p>
        </header>
        <div className="destinations-grid" role="list">
          {DESTINATIONS.map(dest => (
            <article
              key={dest.code}
              className="destination-card"
              onClick={() => handleDestinationClick(dest)}
              role="listitem"
              tabIndex={0}
              onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleDestinationClick(dest); } }}
            >
              <img
                className="destination-image"
                src={dest.image}
                alt={`${dest.name}, ${dest.subtitle}`}
                loading="lazy"
                onError={(e) => {
                  e.currentTarget.src = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&q=80';
                }}
              />
              <div className="destination-overlay">
                <h3 className="destination-name">{dest.name}</h3>
                <p className="destination-subtitle">{dest.subtitle}</p>
                <p className="destination-code">{dest.code}</p>
              </div>
              {dest.popular && <span className="destination-badge">Popular</span>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// ========================================
// Features Section
// ========================================

const FEATURES = [
  {
    icon: ShieldIcon,
    title: 'Reserva Segura',
    description: 'Tu asiento está garantizado con nuestro sistema de apartado de 5 minutos y confirmación instantánea.',
  },
  {
    icon: RefreshIcon,
    title: 'Flexibilidad Total',
    description: 'Cambia tu vuelo sin penalización hasta 24 horas antes. Tu tranquilidad es nuestra prioridad.',
  },
  {
    icon: SupportIcon,
    title: 'Soporte 24/7',
    description: 'Nuestro equipo está disponible todo el día para ayudarte antes, durante y después de tu viaje.',
  },
];

function FeaturesSection() {
  return (
    <section className="features section" aria-labelledby="features-title">
      <div className="container">
        <header className="section-header">
          <h2 id="features-title" className="section-title">Por qué volar con SolMar Air</h2>
          <p className="section-subtitle">Diseñamos cada detalle para que tu experiencia sea inolvidable</p>
        </header>
        <div className="features-grid">
          {FEATURES.map((feature, index) => (
            <article key={index} className="feature-card">
              <div className="feature-icon">
                <feature.icon aria-hidden="true" />
              </div>
              <h3 className="feature-title">{feature.title}</h3>
              <p className="feature-description">{feature.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ShieldIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M23 4v6h-6" />
      <path d="M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  );
}

function SupportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}

// ========================================
// Footer
// ========================================

function Footer() {
  return (
    <footer className="footer" role="contentinfo">
      <div className="footer-inner">
        <div className="footer-brand">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            <path d="M3.27 6.96L12 12.01l8.73-5.05" />
            <path d="M12 22.08V12" />
          </svg>
          SolMar Air
        </div>
        <nav className="footer-links" aria-label="Enlaces del pie de página">
          <a href="/terminos" className="footer-link">Términos y condiciones</a>
          <a href="/privacidad" className="footer-link">Política de privacidad</a>
          <a href="/contacto" className="footer-link">Contacto</a>
          <a href="/faq" className="footer-link">Preguntas frecuentes</a>
        </nav>
        <p className="footer-copyright">© 2026 SolMar Air. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}

// ========================================
// Home Page (Landing) - Con sección de resultados de vuelos
// ========================================

function HomePage() {
  return (
    <div className="app">
      <Navbar />
      <AuthModalWrapper />
      <OfflineBanner />
      <main id="main-content" role="main">
        <HeroBanner />
        <FlightResultsSection />
        <DestinationsSection />
        <FeaturesSection />
      </main>
      <Footer />
    </div>
  );
}

// ========================================
// Flight Results Section (en Home)
// ========================================

function FlightResultsSection() {
  const { searchFlights, searchForm, setSearchForm, searchLoading, searchError, flights, clearFilters } = useFlightResults();
  const resultsRef = useRef<HTMLElement>(null);
  const navigate = useNavigate();

  // Auto-search on mount with URL params
  useEffect(() => {
    searchFlights();
  }, []);

  // Scroll to results when destination filter is applied
  useEffect(() => {
    if (searchForm.destination && flights.length > 0 && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [searchForm.destination, flights.length]);

  // Get destination name from code
  const getDestinationName = (code: string): string => {
    const dest = DESTINATIONS.find(d => d.code === code);
    return dest ? `${dest.name} (${dest.code})` : code;
  };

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

  const hasActiveFilters = searchForm.origin || searchForm.destination || searchForm.date;

  return (
    <section ref={resultsRef} className="results-section-home" aria-labelledby="results-title">
      <div className="container">
        {/* Header con título dinámico y botón limpiar filtros */}
        <header className="results-header">
          <h2 id="results-title" className="results-title">
            {searchForm.destination ? (
              <>
                Vuelos disponibles hacia {getDestinationName(searchForm.destination)}
              </>
            ) : searchForm.origin ? (
              <>
                Vuelos desde {getDestinationName(searchForm.origin)}
              </>
            ) : (
              'Todos los vuelos disponibles'
            )}
            {searchForm.date && <span className="results-date"> · {new Date(searchForm.date).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}</span>}
          </h2>
          <div className="results-count" aria-live="polite">
            {flights.length} vuelo{flights.length !== 1 ? 's' : ''} encontrado{flights.length !== 1 ? 's' : ''}
          </div>
          {hasActiveFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
              Mostrar todos los vuelos
            </button>
          )}
        </header>

        {/* Search form compacto */}
        <form onSubmit={searchFlights} className="search-form search-form-home" noValidate>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="home-origin">Origen</label>
              <input
                id="home-origin"
                type="text"
                placeholder="Código IATA (ej: MEX)"
                value={searchForm.origin}
                onChange={e => setSearchForm(prev => ({ ...prev, origin: e.target.value.toUpperCase() }))}
                maxLength={3}
              />
            </div>
            <div className="form-field">
              <label htmlFor="home-destination">Destino</label>
              <input
                id="home-destination"
                type="text"
                placeholder="Código IATA (ej: CUN)"
                value={searchForm.destination}
                onChange={e => setSearchForm(prev => ({ ...prev, destination: e.target.value.toUpperCase() }))}
                maxLength={3}
              />
            </div>
            <div className="form-field">
              <label htmlFor="home-date">Fecha de salida</label>
              <input
                id="home-date"
                type="date"
                value={searchForm.date}
                onChange={e => setSearchForm(prev => ({ ...prev, date: e.target.value }))}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary btn-block" disabled={searchLoading}>
            {searchLoading ? 'Buscando...' : 'Buscar vuelos'}
          </button>
        </form>

        {searchError && <div className="alert alert-error">{searchError}</div>}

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

        <div className="flights-grid" role="list">
          {searchLoading ? (
            <div className="loading" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 20px' }}>
              <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
              </svg>
              <span style={{ display: 'block', marginTop: '16px', color: 'var(--color-text-secondary)' }}>Cargando vuelos...</span>
            </div>
          ) : flights.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1 / -1', padding: '60px 20px' }}>
              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '16px', opacity: 0.3 }} aria-hidden="true">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              </svg>
              <p>No se encontraron vuelos con los filtros seleccionados.</p>
              <p style={{ fontSize: '0.875rem', marginTop: '8px' }}>Intenta ampliar tu búsqueda o cambiar las fechas.</p>
            </div>
          ) : (
            flights.map(flight => (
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
            ))
          )}
        </div>
      </div>
    </section>
  );
}

function useFlightResults() {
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

  function clearFilters() {
    const newFilters = { origin: '', destination: '', date: '' };
    setFilters(newFilters);
    window.history.replaceState({}, '', '/');
    searchFlights();
  }

  return {
    searchFlights,
    searchForm: filters,
    setSearchForm: (updater: Partial<SearchFilters> | ((prev: SearchFilters) => SearchFilters)) => {
      setFilters(prev => typeof updater === 'function' ? updater(prev) : { ...prev, ...updater });
    },
    searchLoading: loading,
    searchError: error,
    flights,
    clearFilters,
  };
}

// ========================================
// Flight Search Page (Results)
// ========================================

function FlightSearchPage() {
  return (
    <div className="app">
      <Navbar />
      <AuthModalWrapper />
      <OfflineBanner />
      <main id="main-content" role="main">
        <FlightSearch />
      </main>
      <Footer />
    </div>
  );
}

// ========================================
// Seat Map Page - Fetches flight from URL and sets in context
// ========================================

function SeatMapPage() {
  const { currentFlight, setCurrentFlight, setSelectedSeat } = useAppContext();
  const { flightId } = useParams<{ flightId: string }>();
  const [loadingFlight, setLoadingFlight] = useState(true);
  const [flightError, setFlightError] = useState<string | null>(null);

  useEffect(() => {
    if (!flightId) {
      setFlightError('ID de vuelo no válido');
      setLoadingFlight(false);
      return;
    }

    // Clear any previous seat selection when flight changes
    setSelectedSeat(null);

    const fetchFlight = async () => {
      setLoadingFlight(true);
      try {
        const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api/flights`);
        if (!response.ok) throw new Error('Error al obtener vuelos');
        const flights = await response.json();
        const flight = flights.find((f: Flight) => f.id === flightId);
        if (flight) {
          setCurrentFlight(flight);
          setFlightError(null);
        } else {
          setFlightError('Vuelo no encontrado');
        }
      } catch (err) {
        setFlightError(err instanceof Error ? err.message : 'Error al cargar el vuelo');
      } finally {
        setLoadingFlight(false);
      }
    };

    fetchFlight();
  }, [flightId, setCurrentFlight, setSelectedSeat]);

  if (loadingFlight) {
    return (
      <div className="app">
        <Navbar />
        <AuthModalWrapper />
        <OfflineBanner />
        <main id="main-content" role="main">
          <div className="loading-full">Cargando información del vuelo...</div>
        </main>
        <Footer />
      </div>
    );
  }

  if (flightError || !currentFlight) {
    return (
      <div className="app">
        <Navbar />
        <AuthModalWrapper />
        <OfflineBanner />
        <main id="main-content" role="main">
          <div className="error-state" style={{ padding: '60px 20px', textAlign: 'center' }}>
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom: '16px', opacity: 0.3 }} aria-hidden="true">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
            </svg>
            <p>{flightError || 'No se pudo cargar el vuelo'}</p>
            <button className="btn btn-primary" style={{ marginTop: '16px' }} onClick={() => window.location.href = '/'}>Volver a vuelos</button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="app">
      <Navbar />
      <AuthModalWrapper />
      <OfflineBanner />
      <main id="main-content" role="main">
        <SeatMap />
      </main>
      <Footer />
    </div>
  );
}

// ========================================
// Boarding Pass Page
// ========================================

function BoardingPassPage() {
  return (
    <div className="app">
      <Navbar />
      <AuthModalWrapper />
      <OfflineBanner />
      <main id="main-content" role="main">
        <BoardingPass />
      </main>
      <Footer />
    </div>
  );
}

// ========================================
// PNR Lookup Page
// ========================================

function PNRLookupPage() {
  return (
    <div className="app">
      <Navbar />
      <AuthModalWrapper />
      <OfflineBanner />
      <main id="main-content" role="main">
        <PNRLookup />
      </main>
      <Footer />
    </div>
  );
}

// ========================================
// My Bookings Page
// ========================================

function MyBookingsPage() {
  const { user, userPnrs, addUserPnr } = useAppContext();
  const { open: openAuthModal } = useAuthModal();
  const [bookings, setBookings] = useState<BookingDetails[]>([]);
  const [loading, setLoading] = useState(false);
  const [manualPnr, setManualPnr] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualLoading, setManualLoading] = useState(false);
  const [removedPnr, setRemovedPnr] = useState<string | null>(null);

  // Fetch all bookings for stored PNRs
  useEffect(() => {
    if (userPnrs.length === 0) {
      setBookings([]);
      return;
    }

    const fetchAllBookings = async () => {
      setLoading(true);
      const results: BookingDetails[] = [];
      for (const pnr of userPnrs) {
        try {
          const booking = await api.getBooking(pnr);
          if (booking.status === 'CONFIRMED') {
            results.push(booking);
          } else {
            // Remove expired/cancelled bookings from localStorage
            setRemovedPnr(pnr);
          }
        } catch (error) {
          console.warn(`Failed to fetch booking ${pnr}:`, error);
        }
      }
      setBookings(results);
      setLoading(false);
    };

    fetchAllBookings();
  }, [userPnrs]);

  // Remove PNR from localStorage if booking was cancelled/expired
  useEffect(() => {
    if (removedPnr) {
      setBookings(prev => prev.filter(b => b.pnr !== removedPnr));
      // Note: We don't have a removeUserPnr function, but we could add one
      // For now, the stale PNR will be filtered out on next load
      setRemovedPnr(null);
    }
  }, [removedPnr]);

  async function handleManualLookup(e: React.FormEvent) {
    e.preventDefault();
    const normalized = manualPnr.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (normalized.length !== 6) {
      setManualError('El PNR debe tener 6 caracteres alfanuméricos');
      return;
    }

    setManualLoading(true);
    setManualError(null);
    try {
      const booking = await api.getBooking(normalized);
      if (booking.status === 'CONFIRMED') {
        // Add to user's PNR list if not already there
        addUserPnr(normalized);
        // Add to bookings list if not already displayed
        setBookings(prev => {
          if (!prev.some(b => b.pnr === normalized)) {
            return [...prev, booking];
          }
          return prev;
        });
        setManualPnr('');
      } else {
        setManualError('La reserva no está confirmada');
      }
    } catch (err) {
      if (err instanceof Error && 'status' in err && (err as { status: number }).status === 404) {
        setManualError('No se encontró ninguna reserva con ese PNR');
      } else {
        setManualError('Error al buscar la reserva');
      }
    } finally {
      setManualLoading(false);
    }
  }

  function formatDateTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('es-MX', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return (
    <div className="app">
      <Navbar />
      <AuthModalWrapper />
      <OfflineBanner />
      <main id="main-content" role="main">
        <div className="page flight-search-page">
          <header className="page-header">
            <h1>Mis Reservaciones</h1>
            <p className="subtitle">Gestiona tus vuelos y descarga tus pases de abordar</p>
          </header>

          {/* Manual PNR Lookup */}
          <section className="pnr-lookup-section" aria-labelledby="manual-pnr-title">
            <h2 id="manual-pnr-title" className="section-title-sm">Buscar por PNR</h2>
            <form onSubmit={handleManualLookup} className="pnr-form" noValidate>
              <div className="pnr-input-wrapper">
                <label htmlFor="manual-pnr" className="visually-hidden">Código PNR</label>
                <input
                  id="manual-pnr"
                  type="text"
                  placeholder="ABC123"
                  value={manualPnr}
                  onChange={e => setManualPnr(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  maxLength={6}
                  autoComplete="off"
                  className="pnr-input"
                  aria-describedby={manualError ? 'manual-pnr-error' : undefined}
                  disabled={manualLoading}
                />
              </div>
              {manualError && (
                <div id="manual-pnr-error" className="alert alert-error" role="alert">
                  {manualError}
                </div>
              )}
              <button type="submit" className="btn btn-primary btn-block" disabled={manualLoading || manualPnr.length !== 6}>
                {manualLoading ? 'Buscando...' : 'Consultar reserva'}
              </button>
            </form>
            <p className="pnr-info">El PNR es un código de 6 caracteres (letras y números) que recibiste al confirmar tu compra. Ejemplo: <code>X7K9M2</code></p>
          </section>

          {/* Bookings List */}
          <section className="bookings-list-section" aria-labelledby="bookings-title">
            <h2 id="bookings-title" className="section-title-sm">
              Tus reservaciones confirmadas
              {bookings.length > 0 && <span className="bookings-count">({bookings.length})</span>}
            </h2>

            {loading ? (
              <div className="loading" style={{ textAlign: 'center', padding: '40px 20px' }}>
                <svg className="spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" strokeOpacity="0.25" />
                  <path d="M12 2a10 10 0 0 1 10 10" strokeLinecap="round" />
                </svg>
                <span style={{ display: 'block', marginTop: '16px', color: 'var(--color-text-secondary)' }}>Cargando tus reservaciones...</span>
              </div>
            ) : bookings.length === 0 ? (
              <div className="empty-state" style={{ padding: '60px 20px' }}>
                <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ margin: '0 auto 24px', opacity: 0.3 }} aria-hidden="true">
                  <path d="M15 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
                  <path d="M8 7h9" />
                  <path d="M8 11h10" />
                  <path d="M8 15h7" />
                  <rect x="3" y="5" width="7" height="16" rx="2" />
                </svg>
                {user ? (
                  <>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', margin: '0 0 8px' }}>No tienes reservaciones aún</h2>
                    <p style={{ color: 'var(--color-text-secondary)', margin: '0 0 24px' }}>Cuando reserves un vuelo, aparecerá aquí con tu PNR y pase de abordar.</p>
                    <Link to="/" className="btn btn-primary">Buscar vuelos</Link>
                  </>
                ) : (
                  <>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', margin: '0 0 8px' }}>Inicia sesión para ver tus reservaciones</h2>
                    <p style={{ color: 'var(--color-text-secondary)', margin: '0 0 24px' }}>Accede a tu cuenta para ver el historial de vuelos y gestionar tus reservas.</p>
                    <button className="btn btn-primary" onClick={openAuthModal}>Iniciar sesión</button>
                  </>
                )}
              </div>
            ) : (
              <div className="bookings-grid" role="list">
                {bookings.map(booking => (
                  <article key={booking.pnr} className="booking-card" role="listitem">
                    <header className="booking-card-header">
                      <div className="booking-airline">
                        <span className="booking-airline-name">{booking.flight.airline}</span>
                        <span className="booking-flight-number">{booking.flight.flightNumber}</span>
                      </div>
                      <div className="booking-pnr">
                        <span className="booking-pnr-label">PNR</span>
                        <span className="booking-pnr-code">{booking.pnr}</span>
                      </div>
                    </header>
                    <div className="booking-card-body">
                      <div className="booking-route">
                        <div className="booking-route-point origin">
                          <span className="booking-route-code">{booking.flight.originCode}</span>
                          <span className="booking-route-city">{booking.flight.origin}</span>
                        </div>
                        <div className="booking-route-line">
                          <span className="booking-route-separator" aria-hidden="true">── ✈ ──</span>
                          <span className="booking-route-duration">{formatDuration(booking.flight.duration)}</span>
                        </div>
                        <div className="booking-route-point destination">
                          <span className="booking-route-code">{booking.flight.destCode}</span>
                          <span className="booking-route-city">{booking.flight.destination}</span>
                        </div>
                      </div>
                      <div className="booking-details">
                        <div className="booking-detail">
                          <span className="booking-detail-label">SALIDA</span>
                          <span className="booking-detail-value">{formatDateTime(booking.flight.departureTime)}</span>
                        </div>
                        <div className="booking-detail">
                          <span className="booking-detail-label">ASIENTO</span>
                          <span className="booking-detail-value seat-code">{booking.seatCode}</span>
                        </div>
                        <div className="booking-detail">
                          <span className="booking-detail-label">PASAJERO</span>
                          <span className="booking-detail-value">{booking.passengerName}</span>
                        </div>
                        <div className="booking-detail">
                          <span className="booking-detail-label">ESTADO</span>
                          <span className="booking-detail-value status-confirmed">CONFIRMADO</span>
                        </div>
                      </div>
                    </div>
                    <footer className="booking-card-actions">
                      <Link
                        to={`/boarding-pass/${booking.pnr}`}
                        className="btn btn-primary"
                      >
                        Ver pase de abordar
                      </Link>
                    </footer>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

// ========================================
// Destinations Page (Placeholder)
// ========================================

function DestinationsPage() {
  return (
    <div className="app">
      <Navbar />
      <AuthModalWrapper />
      <OfflineBanner />
      <main id="main-content" role="main">
        <div className="page flight-search-page">
          <header className="page-header">
            <h1>Destinos de Verano</h1>
            <p className="subtitle">Explora todos los destinos disponibles esta temporada</p>
          </header>
          <DestinationsSection />
        </div>
      </main>
      <Footer />
    </div>
  );
}

// ========================================
// App Routes
// ========================================

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/vuelos" element={<FlightSearchPage />} />
      <Route path="/destinos" element={<DestinationsPage />} />
      <Route path="/mis-reservas" element={<MyBookingsPage />} />
      <Route path="/flights/:flightId/seats" element={<SeatMapPage />} />
      <Route path="/boarding-pass/:pnr" element={<BoardingPassPage />} />
      <Route path="/pnr-lookup" element={<PNRLookupPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

// ========================================
// Main App
// ========================================

function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AuthModalProvider>
          <AppRoutes />
        </AuthModalProvider>
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;