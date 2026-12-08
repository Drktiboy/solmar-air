import { Request, Response } from 'express';
import { flightService } from '../services/flightService';
import { asyncHandler } from '../middlewares/errorHandler';
import { bookingSchema } from '../utils/validation';

export const bookingController = {
  createBooking: asyncHandler(async (req: Request, res: Response) => {
    const input = bookingSchema.parse(req.body);

    const result = await flightService.createBooking(
      input.holdToken,
      input.flightId,
      input.seatCode,
      input.passengerName,
      input.passengerEmail,
      input.passengerPhone
    );

    res.status(201).json(result);
  }),

  getBooking: asyncHandler(async (req: Request, res: Response) => {
    const pnr = req.params['pnr'] as string;
    const booking = await flightService.getBookingByPnr(pnr.toUpperCase());

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    res.json(booking);
  }),
};