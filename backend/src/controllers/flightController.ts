import { Request, Response } from 'express';
import { flightService } from '../services/flightService';
import { asyncHandler } from '../middlewares/errorHandler';
import { flightQuerySchema, holdSeatSchema } from '../utils/validation';

export const flightController = {
  getFlights: asyncHandler(async (req: Request, res: Response) => {
    const query = flightQuerySchema.parse(req.query);
    const filters: { origin?: string; destination?: string; date?: Date } = {};

    if (query.origin) filters.origin = query.origin;
    if (query.destination) filters.destination = query.destination;
    if (query.date) filters.date = new Date(query.date);

    const flights = await flightService.getFlights(filters);
    res.json(flights);
  }),

  getFlightSeats: asyncHandler(async (req: Request, res: Response) => {
    const id = req.params['id'] as string;
    const result = await flightService.getFlightWithSeats(id);

    if (!result) {
      return res.status(404).json({ error: 'Flight not found' });
    }

    res.json(result);
  }),

  holdSeat: asyncHandler(async (req: Request, res: Response) => {
    const id = req.params['id'] as string;
    const input = holdSeatSchema.parse(req.body);

    const result = await flightService.holdSeat(
      id,
      input.seatCode,
      input.passengerName,
      input.passengerEmail,
      input.passengerPhone
    );

    res.status(201).json(result);
  }),
};