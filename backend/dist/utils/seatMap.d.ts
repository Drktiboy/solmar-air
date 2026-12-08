export type SeatState = 'AVAILABLE' | 'HELD' | 'CONFIRMED' | 'SELECTED';
export interface SeatInfo {
    seatCode: string;
    state: SeatState;
    holdToken?: string;
    expiresAt?: Date | null;
    pnr?: string;
    passengerName?: string;
}
export declare function generateSeatCodes(totalRows: number, seatColumns: string): string[];
export declare function buildSeatMap(totalRows: number, seatColumns: string, reservations: Array<{
    seatCode: string;
    status: string;
    holdToken?: string | null;
    expiresAt?: Date | null;
    pnr?: string | null;
    passengerName?: string;
}>): SeatInfo[];
export declare function getCabinLayout(seatColumns: string): {
    left: string[];
    right: string[];
};
//# sourceMappingURL=seatMap.d.ts.map