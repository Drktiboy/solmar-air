interface BoardingPassEmailData {
    pnr: string;
    passengerName: string;
    passengerEmail: string;
    airline: string;
    flightNumber: string;
    origin: string;
    originCode: string;
    destination: string;
    destCode: string;
    departureTime: Date;
    seatCode: string;
    gate: string;
}
export declare function sendBoardingPassEmail(data: BoardingPassEmailData): Promise<boolean>;
export {};
//# sourceMappingURL=emailService.d.ts.map