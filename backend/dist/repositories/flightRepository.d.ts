import { Flight, SeatReservation } from '@prisma/client';
export declare const flightRepository: {
    findAll(filters?: {
        origin?: string;
        destination?: string;
        date?: Date;
    }): Promise<Flight[]>;
    findById(id: string): Promise<Flight | null>;
    findByIdWithSeats(id: string): Promise<(Flight & {
        seats: SeatReservation[];
    }) | null>;
    getSeatReservations(flightId: string): Promise<SeatReservation[]>;
    cleanupExpiredHolds(flightId: string): Promise<number>;
    holdSeat(flightId: string, seatCode: string, passengerName: string, passengerEmail: string, passengerPhone: string | undefined, holdToken: string, expiresAt: Date): Promise<SeatReservation>;
    confirmBooking(holdToken: string, pnr: string): Promise<SeatReservation | null>;
    findByHoldToken(holdToken: string): Promise<SeatReservation | null>;
    findByPnr(pnr: string): Promise<(SeatReservation & {
        flight: Flight;
    }) | null>;
    findConfirmedByHoldToken(holdToken: string): Promise<SeatReservation | null>;
};
//# sourceMappingURL=flightRepository.d.ts.map