import type {
  Flight,
  FlightWithSeats,
  HoldSeatResponse,
  BookingResponse,
  BookingDetails,
  SearchFilters,
  HoldSeatRequest,
  BookingRequest,
  ApiError as ApiErrorType,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export class ApiError extends Error {
  status: number;
  code: string | undefined;
  details?: ApiErrorType['details'];

  constructor(status: number, code: string | undefined, message: string, details?: ApiErrorType['details']) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type');
  const isJson = contentType?.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    const errorData = data as ApiErrorType;
    throw new ApiError(
      response.status,
      errorData.code,
      errorData.message || errorData.error || 'An error occurred',
      errorData.details
    );
  }

  return data as T;
}

export const api = {
  async searchFlights(filters: SearchFilters = {}): Promise<Flight[]> {
    const params = new URLSearchParams();
    if (filters.origin) params.append('origin', filters.origin);
    if (filters.destination) params.append('destination', filters.destination);
    if (filters.date) params.append('date', filters.date);

    const response = await fetch(`${API_BASE_URL}/api/flights?${params.toString()}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    return handleResponse<Flight[]>(response);
  },

  async getFlightWithSeats(flightId: string): Promise<FlightWithSeats> {
    const response = await fetch(`${API_BASE_URL}/api/flights/${flightId}/seats`, {
      headers: { 'Content-Type': 'application/json' },
    });
    return handleResponse<FlightWithSeats>(response);
  },

  async holdSeat(flightId: string, data: HoldSeatRequest): Promise<HoldSeatResponse> {
    const response = await fetch(`${API_BASE_URL}/api/flights/${flightId}/seats/hold`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<HoldSeatResponse>(response);
  },

  async createBooking(data: BookingRequest): Promise<BookingResponse> {
    const response = await fetch(`${API_BASE_URL}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return handleResponse<BookingResponse>(response);
  },

  async getBooking(pnr: string): Promise<BookingDetails> {
    const response = await fetch(`${API_BASE_URL}/api/bookings/${pnr}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    return handleResponse<BookingDetails>(response);
  },

  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    const response = await fetch(`${API_BASE_URL}/api/health`);
    return handleResponse(response);
  },
};