import { SeatInfo } from '../utils/seatMap';
export declare const flightService: {
    getFlights(filters?: {
        origin?: string;
        destination?: string;
        date?: Date;
    }): Promise<{
        id: string;
        airline: string;
        flightNumber: string;
        origin: string;
        originCode: string;
        destination: string;
        destCode: string;
        departureTime: Date;
        duration: number;
        basePrice: number;
        totalRows: number;
        seatColumns: string;
        createdAt: Date;
        updatedAt: Date;
    }[]>;
    getFlightWithSeats(flightId: string): Promise<{
        flight: {
            id: string;
            airline: string;
            flightNumber: string;
            origin: string;
            originCode: string;
            destination: string;
            destCode: string;
            departureTime: Date;
            duration: number;
            basePrice: number;
            totalRows: number;
            seatColumns: string;
        };
        seats: SeatInfo[];
        cabinLayout: {
            left: string[];
            right: string[];
        };
    } | null>;
    holdSeat(flightId: string, seatCode: string, passengerName: string, passengerEmail: string, passengerPhone: string | undefined): Promise<{
        holdToken: string;
        expiresAt: Date;
        seat: SeatInfo;
    }>;
    createBooking(holdToken: string | undefined, flightId: string | undefined, seatCode: string | undefined, passengerName: string, passengerEmail: string, passengerPhone: string | undefined): Promise<{
        pnr: string;
        seatCode: string;
        flight: {
            id: string;
            flightNumber: string;
            airline: string;
            origin: string;
            destination: string;
            departureTime: Date;
        };
        emailSent: boolean;
    }>;
    getBookingByPnr(pnr: string): Promise<{
        pnr: string | null;
        seatCode: string;
        passengerName: string;
        passengerEmail: string;
        passengerPhone: string | null;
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
            departureTime: Date;
            duration: number;
            basePrice: number;
        };
    } | null>;
};
//# sourceMappingURL=flightService.d.ts.map