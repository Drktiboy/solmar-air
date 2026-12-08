import type { StoredHoldData } from '../types';

const STORAGE_KEYS = {
  HOLD_DATA: 'airline_hold_data',
  OFFLINE_QUEUE: 'airline_offline_queue',
} as const;

export function saveHoldData(data: StoredHoldData): void {
  try {
    localStorage.setItem(STORAGE_KEYS.HOLD_DATA, JSON.stringify(data));
  } catch (error) {
    console.warn('Failed to save hold data to localStorage:', error);
  }
}

export function getHoldData(): StoredHoldData | null {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.HOLD_DATA);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.warn('Failed to read hold data from localStorage:', error);
    return null;
  }
}

export function clearHoldData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.HOLD_DATA);
  } catch (error) {
    console.warn('Failed to clear hold data from localStorage:', error);
  }
}

export function isHoldDataValid(data: StoredHoldData | null): boolean {
  if (!data) return false;
  const now = Date.now();
  const expiresAt = new Date(data.expiresAt).getTime();
  return expiresAt > now && (now - data.timestamp) < 24 * 60 * 60 * 1000;
}

interface OfflineAction {
  type: 'CREATE_BOOKING';
  payload: {
    holdToken: string;
    passengerName: string;
    passengerEmail: string;
    passengerPhone?: string;
  };
  timestamp: number;
}

export function queueOfflineAction(action: OfflineAction): void {
  try {
    const existing = getOfflineQueue();
    existing.push(action);
    localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(existing));
  } catch (error) {
    console.warn('Failed to queue offline action:', error);
  }
}

export function getOfflineQueue(): OfflineAction[] {
  try {
    const data = localStorage.getItem(STORAGE_KEYS.OFFLINE_QUEUE);
    return data ? JSON.parse(data) : [];
  } catch (error) {
    console.warn('Failed to read offline queue:', error);
    return [];
  }
}

export function clearOfflineQueue(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.OFFLINE_QUEUE);
  } catch (error) {
    console.warn('Failed to clear offline queue:', error);
  }
}

export function removeOfflineAction(index: number): void {
  try {
    const queue = getOfflineQueue();
    queue.splice(index, 1);
    localStorage.setItem(STORAGE_KEYS.OFFLINE_QUEUE, JSON.stringify(queue));
  } catch (error) {
    console.warn('Failed to remove offline action:', error);
  }
}