export interface Flight {
  id: string;
  airline: string;
  flightNumber: string;
  origin: string;
  originCode: string;
  destination: string;
  destCode: string;
  departureTime: string;
  duration: number;
  basePrice: number;
  totalRows: number;
  seatColumns: string;
}

export interface SeatInfo {
  seatCode: string;
  state: 'AVAILABLE' | 'HELD' | 'CONFIRMED' | 'SELECTED';
  holdToken?: string;
  expiresAt?: string | null;
  pnr?: string;
  passengerName?: string;
}

export interface CabinLayout {
  left: string[];
  right: string[];
}

export interface FlightWithSeats {
  flight: Flight;
  seats: SeatInfo[];
  cabinLayout: CabinLayout;
}

export interface HoldSeatResponse {
  holdToken: string;
  expiresAt: string;
  seat: SeatInfo;
}

export interface BookingResponse {
  pnr: string;
  seatCode: string;
  flight: {
    id: string;
    flightNumber: string;
    airline: string;
    origin: string;
    destination: string;
    departureTime: string;
  };
  emailSent: boolean;
}

export interface BookingDetails {
  pnr: string;
  seatCode: string;
  passengerName: string;
  passengerEmail: string;
  passengerPhone?: string;
  status: string;
  emailSent: boolean;
  flight: {
    id: string;
    airline: string;
    flightNumber: string;
    origin: string;
    originCode: string;
    destination: string;
    destCode: string;
    departureTime: string;
    duration: number;
    basePrice: number;
  };
}

export interface ApiError {
  error: string;
  message?: string;
  code?: string;
  details?: Array<{ field: string; message: string }>;
}

export interface SearchFilters {
  origin?: string;
  destination?: string;
  date?: string;
}

export interface HoldSeatRequest {
  seatCode: string;
  passengerName: string;
  passengerEmail: string;
  passengerPhone?: string;
}

export interface BookingRequest {
  holdToken?: string;
  flightId?: string;
  seatCode?: string;
  passengerName: string;
  passengerEmail: string;
  passengerPhone?: string;
}

export interface StoredHoldData {
  holdToken: string;
  flightId: string;
  seatCode: string;
  passengerName: string;
  passengerEmail: string;
  passengerPhone?: string;
  expiresAt: string;
  timestamp: number;
}