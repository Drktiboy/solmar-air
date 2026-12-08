import { z } from 'zod';
export declare const holdSeatSchema: z.ZodObject<{
    seatCode: z.ZodString;
    passengerName: z.ZodString;
    passengerEmail: z.ZodString;
    passengerPhone: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    seatCode: string;
    passengerName: string;
    passengerEmail: string;
    passengerPhone?: string | undefined;
}, {
    seatCode: string;
    passengerName: string;
    passengerEmail: string;
    passengerPhone?: string | undefined;
}>;
export declare const bookingSchema: z.ZodEffects<z.ZodObject<{
    holdToken: z.ZodOptional<z.ZodString>;
    flightId: z.ZodOptional<z.ZodString>;
    seatCode: z.ZodOptional<z.ZodString>;
    passengerName: z.ZodString;
    passengerEmail: z.ZodString;
    passengerPhone: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    passengerName: string;
    passengerEmail: string;
    flightId?: string | undefined;
    seatCode?: string | undefined;
    passengerPhone?: string | undefined;
    holdToken?: string | undefined;
}, {
    passengerName: string;
    passengerEmail: string;
    flightId?: string | undefined;
    seatCode?: string | undefined;
    passengerPhone?: string | undefined;
    holdToken?: string | undefined;
}>, {
    passengerName: string;
    passengerEmail: string;
    flightId?: string | undefined;
    seatCode?: string | undefined;
    passengerPhone?: string | undefined;
    holdToken?: string | undefined;
}, {
    passengerName: string;
    passengerEmail: string;
    flightId?: string | undefined;
    seatCode?: string | undefined;
    passengerPhone?: string | undefined;
    holdToken?: string | undefined;
}>;
export declare const flightQuerySchema: z.ZodObject<{
    origin: z.ZodOptional<z.ZodString>;
    destination: z.ZodOptional<z.ZodString>;
    date: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    origin?: string | undefined;
    destination?: string | undefined;
    date?: string | undefined;
}, {
    origin?: string | undefined;
    destination?: string | undefined;
    date?: string | undefined;
}>;
export type HoldSeatInput = z.infer<typeof holdSeatSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;
export type FlightQueryInput = z.infer<typeof flightQuerySchema>;
//# sourceMappingURL=validation.d.ts.map