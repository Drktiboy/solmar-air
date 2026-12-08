import { z } from 'zod';

export const holdSeatSchema = z.object({
  seatCode: z.string().min(1).max(4).regex(/^\d+[A-F]$/),
  passengerName: z.string().min(1).max(100),
  passengerEmail: z.string().email(),
  passengerPhone: z.string().max(20).optional(),
});

export const bookingSchema = z.object({
  holdToken: z.string().optional(),
  flightId: z.string().cuid().optional(),
  seatCode: z.string().min(1).max(4).regex(/^\d+[A-F]$/).optional(),
  passengerName: z.string().min(1).max(100),
  passengerEmail: z.string().email(),
  passengerPhone: z.string().max(20).optional(),
}).refine((data) => data.holdToken || (data.flightId && data.seatCode), {
  message: 'Either holdToken or both flightId and seatCode are required',
  path: ['holdToken'],
});

export const flightQuerySchema = z.object({
  origin: z.string().optional(),
  destination: z.string().optional(),
  date: z.string().datetime().optional(),
});

export type HoldSeatInput = z.infer<typeof holdSeatSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;
export type FlightQueryInput = z.infer<typeof flightQuerySchema>;