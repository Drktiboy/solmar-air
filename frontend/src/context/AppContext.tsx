import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { Flight, StoredHoldData, BookingDetails } from '../types';
import { saveHoldData, getHoldData, clearHoldData, isHoldDataValid, getOfflineQueue, removeOfflineAction } from '../utils/storage';
import { api, ApiError } from '../api/client';

interface PassengerData {
  name: string;
  email: string;
  phone: string;
}

interface User {
  name: string;
  email: string;
  avatar: string;
  provider: 'google' | 'apple' | 'facebook' | 'email';
}

interface AppContextType {
  currentFlight: Flight | null;
  setCurrentFlight: (flight: Flight | null) => void;
  selectedSeat: string | null;
  setSelectedSeat: (seat: string | null) => void;
  passengerData: PassengerData;
  setPassengerData: (data: Partial<PassengerData>) => void;
  holdData: StoredHoldData | null;
  setHoldData: (data: StoredHoldData | null) => void;
  bookingData: BookingDetails | null;
  setBookingData: (data: BookingDetails | null) => void;
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  offlineQueue: Array<{ type: string; payload: unknown; timestamp: number }>;
  retryOfflineActions: () => Promise<void>;
  user: User | null;
  setUser: (user: User | null) => void;
  login: (userData: User | null) => void;
  logout: () => void;
  // PNR management for "Mis Reservaciones"
  userPnrs: string[];
  addUserPnr: (pnr: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

const STORAGE_KEY_USER = 'solmar_user';
const STORAGE_KEY_USER_PNRS = 'solmar_user_pnrs';

function generateAvatar(name: string): string {
  const initials = name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  return initials;
}

function getInitialUser(): User | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_USER);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.warn('Failed to read user from localStorage:', error);
  }
  return null;
}

function getInitialUserPnrs(): string[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_USER_PNRS);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.warn('Failed to read user PNRs from localStorage:', error);
  }
  return [];
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentFlight, setCurrentFlight] = useState<Flight | null>(null);
  const [selectedSeat, setSelectedSeat] = useState<string | null>(null);
  const [passengerData, setPassengerDataState] = useState<PassengerData>({ name: '', email: '', phone: '' });
  const [holdData, setHoldData] = useState<StoredHoldData | null>(null);
  const [bookingData, setBookingData] = useState<BookingDetails | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [offlineQueue, setOfflineQueue] = useState<Array<{ type: string; payload: unknown; timestamp: number }>>([]);
  const [user, setUserState] = useState<User | null>(() => getInitialUser());
  const [userPnrs, setUserPnrs] = useState<string[]>(() => getInitialUserPnrs());

  const setPassengerData = useCallback((data: Partial<PassengerData>) => {
    setPassengerDataState(prev => ({ ...prev, ...data }));
  }, []);

  const setUser = useCallback((userData: User | null) => {
    if (userData) {
      const newUser: User = {
        ...userData,
        avatar: userData.avatar || generateAvatar(userData.name),
      };
      setUserState(newUser);
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(newUser));
      // Auto-fill passenger data
      setPassengerDataState(prev => ({
        ...prev,
        name: userData.name,
        email: userData.email,
      }));
    } else {
      setUserState(null);
      localStorage.removeItem(STORAGE_KEY_USER);
    }
  }, []);

  const logout = useCallback(() => {
    setUserState(null);
    localStorage.removeItem(STORAGE_KEY_USER);
    setPassengerDataState({ name: '', email: '', phone: '' });
    // Note: We keep userPnrs so the user can still see their bookings after logout
    // If they want to clear history, they'd need to clear localStorage manually
  }, []);

  const addUserPnr = useCallback((pnr: string) => {
    setUserPnrs(prev => {
      const upperPnr = pnr.toUpperCase();
      if (!prev.includes(upperPnr)) {
        const updated = [...prev, upperPnr];
        localStorage.setItem(STORAGE_KEY_USER_PNRS, JSON.stringify(updated));
        return updated;
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      retryOfflineActions();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);

    const stored = getHoldData();
    if (stored && isHoldDataValid(stored)) {
      setHoldData(stored);
    } else if (stored) {
      clearHoldData();
    }

    const queue = getOfflineQueue();
    setOfflineQueue(queue);

    // Restore user session from localStorage on app load
    const storedUser = getInitialUser();
    if (storedUser) {
      setUserState(storedUser);
      setPassengerDataState(prev => ({
        ...prev,
        name: storedUser.name,
        email: storedUser.email,
      }));
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const retryOfflineActions = useCallback(async () => {
    const queue = getOfflineQueue();
    if (queue.length === 0) return;

    for (let i = 0; i < queue.length; i++) {
      const action = queue[i];
      try {
        if (action.type === 'CREATE_BOOKING') {
          const result = await api.createBooking(action.payload as Parameters<typeof api.createBooking>[0]);
          // Add PNR to user's list if booking was successful
          if (result?.pnr) {
            addUserPnr(result.pnr);
          }
        }
        removeOfflineAction(i);
        i--;
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          removeOfflineAction(i);
          i--;
        }
      }
    }
    setOfflineQueue(getOfflineQueue());
  }, [addUserPnr]);

  return (
    <AppContext.Provider
      value={{
        currentFlight,
        setCurrentFlight,
        selectedSeat,
        setSelectedSeat,
        passengerData,
        setPassengerData,
        holdData,
        setHoldData: (data: StoredHoldData | null) => {
          if (data) saveHoldData(data);
          else clearHoldData();
          setHoldData(data);
        },
        bookingData,
        setBookingData,
        isOnline,
        setIsOnline,
        offlineQueue,
        retryOfflineActions,
        user,
        setUser,
        login: setUser,
        logout,
        userPnrs,
        addUserPnr,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}