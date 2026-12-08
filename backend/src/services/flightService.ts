import { PrismaClient } from '@prisma/client';
import { flightRepository } from '../repositories/flightRepository';
import { generatePNR, generateHoldToken } from '../utils/pnr';
import { buildSeatMap, SeatInfo } from '../utils/seatMap';
import { AppError } from '../middlewares/errorHandler';
import { sendBoardingPassEmail } from './emailService';

const prisma = new PrismaClient();
const HOLD_DURATION_MS = 5 * 60 * 1000; // 5 minutes

export const flightService = {
  async getFlights(filters?: { origin?: string; destination?: string; date?: Date }) {
    return flightRepository.findAll(filters);
  },

  async getFlightWithSeats(flightId: string): Promise<{
    flight: { id: string; airline: string; flightNumber: string; origin: string; originCode: string; destination: string; destCode: string; departureTime: Date; duration: number; basePrice: number; totalRows: number; seatColumns: string };
    seats: SeatInfo[];
    cabinLayout: { left: string[]; right: string[] };
  } | null> {
    const flight = await flightRepository.findByIdWithSeats(flightId);
    if (!flight) return null;

    await flightRepository.cleanupExpiredHolds(flightId);

    const freshFlight = await flightRepository.findByIdWithSeats(flightId);
    if (!freshFlight) return null;

    const seats = buildSeatMap(freshFlight.totalRows, freshFlight.seatColumns, freshFlight.seats);
    const cabinLayout = (() => {
      const cols = freshFlight.seatColumns.split('-');
      const startCol = cols[0];
      const endCol = cols[1];
      if (!startCol || !endCol) return { left: [] as string[], right: [] as string[] };
      const start = startCol.charCodeAt(0);
      const end = endCol.charCodeAt(0);
      const count = end - start + 1;
      const letters = Array.from({ length: count }, (_, i) => String.fromCharCode(start + i));
      const mid = Math.ceil(count / 2);
      return { left: letters.slice(0, mid), right: letters.slice(mid) };
    })();

    return {
      flight: {
        id: freshFlight.id,
        airline: freshFlight.airline,
        flightNumber: freshFlight.flightNumber,
        origin: freshFlight.origin,
        originCode: freshFlight.originCode,
        destination: freshFlight.destination,
        destCode: freshFlight.destCode,
        departureTime: freshFlight.departureTime,
        duration: freshFlight.duration,
        basePrice: freshFlight.basePrice,
        totalRows: freshFlight.totalRows,
        seatColumns: freshFlight.seatColumns,
      },
      seats,
      cabinLayout,
    };
  },

  async holdSeat(
    flightId: string,
    seatCode: string,
    passengerName: string,
    passengerEmail: string,
    passengerPhone: string | undefined
  ): Promise<{ holdToken: string; expiresAt: Date; seat: SeatInfo }> {
    const flight = await flightRepository.findById(flightId);
    if (!flight) {
      throw new AppError(404, 'Flight not found', 'FLIGHT_NOT_FOUND');
    }

    const holdToken = generateHoldToken();
    const expiresAt = new Date(Date.now() + HOLD_DURATION_MS);

    try {
      await prisma.$transaction(async (tx) => {
        // Clean expired holds for this seat
        await tx.seatReservation.deleteMany({
          where: {
            flightId,
            seatCode,
            status: 'HELD',
            expiresAt: { lte: new Date() },
          },
        });

        // Check if seat is already held (valid) or confirmed
        const existing = await tx.seatReservation.findUnique({
          where: { flightId_seatCode: { flightId, seatCode } },
        });

        if (existing) {
          if (existing.status === 'CONFIRMED') {
            throw new AppError(409, 'Seat is already confirmed', 'SEAT_CONFIRMED');
          }
          if (existing.status === 'HELD' && existing.expiresAt && new Date(existing.expiresAt) > new Date()) {
            throw new AppError(409, 'Seat is already held by another user', 'SEAT_HELD');
          }
        }

        await tx.seatReservation.create({
          data: {
            flightId,
            seatCode,
            passengerName,
            passengerEmail,
            passengerPhone,
            status: 'HELD',
            holdToken,
            expiresAt,
          },
        });
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (error instanceof Error && 'code' in error && (error as { code: string }).code === 'P2002') {
        throw new AppError(409, 'Seat is already reserved or held', 'SEAT_CONFLICT');
      }
      throw error;
    }

    return {
      holdToken,
      expiresAt,
      seat: { seatCode, state: 'HELD', holdToken, expiresAt },
    };
  },

  async createBooking(
    holdToken: string | undefined,
    flightId: string | undefined,
    seatCode: string | undefined,
    passengerName: string,
    passengerEmail: string,
    passengerPhone: string | undefined
  ): Promise<{ pnr: string; seatCode: string; flight: { id: string; flightNumber: string; airline: string; origin: string; destination: string; departureTime: Date }; emailSent: boolean }> {
    if (holdToken) {
      // Idempotency: check if this holdToken already has a confirmed booking
      const existingConfirmed = await flightRepository.findConfirmedByHoldToken(holdToken);
      if (existingConfirmed) {
        const flight = await flightRepository.findById(existingConfirmed.flightId);
        return {
          pnr: existingConfirmed.pnr!,
          seatCode: existingConfirmed.seatCode,
          flight: {
            id: flight!.id,
            flightNumber: flight!.flightNumber,
            airline: flight!.airline,
            origin: flight!.origin,
            destination: flight!.destination,
            departureTime: flight!.departureTime,
          },
          emailSent: false,
        };
      }

      const held = await flightRepository.findByHoldToken(holdToken);
      if (!held) {
        throw new AppError(409, 'Invalid or expired hold token', 'INVALID_HOLD_TOKEN');
      }
      if (held.status !== 'HELD') {
        throw new AppError(409, 'Seat is no longer held', 'SEAT_NOT_HELD');
      }
      if (held.expiresAt && new Date(held.expiresAt) <= new Date()) {
        throw new AppError(409, 'Hold has expired', 'HOLD_EXPIRED');
      }

      const pnr = generatePNR();
      const confirmed = await prisma.$transaction(async (tx) => {
        return tx.seatReservation.update({
          where: { holdToken },
          data: {
            status: 'CONFIRMED',
            pnr,
            expiresAt: null,
            passengerName,
            passengerEmail,
            passengerPhone,
          },
        });
      });

      const flight = await flightRepository.findById(confirmed.flightId);

      // Send boarding pass email after successful confirmation
      let emailSent = false;
      try {
        emailSent = await sendBoardingPassEmail({
          pnr: confirmed.pnr!,
          passengerName,
          passengerEmail,
          airline: flight!.airline,
          flightNumber: flight!.flightNumber,
          origin: flight!.origin,
          originCode: flight!.originCode,
          destination: flight!.destination,
          destCode: flight!.destCode,
          departureTime: flight!.departureTime,
          seatCode: confirmed.seatCode,
          gate: 'B4',
        });
      } catch {
        // Email failure should not affect booking confirmation
        emailSent = false;
      }

      return {
        pnr: confirmed.pnr!,
        seatCode: confirmed.seatCode,
        flight: {
          id: flight!.id,
          flightNumber: flight!.flightNumber,
          airline: flight!.airline,
          origin: flight!.origin,
          destination: flight!.destination,
          departureTime: flight!.departureTime,
        },
        emailSent,
      };
    }

    if (!flightId || !seatCode) {
      throw new AppError(400, 'Either holdToken or both flightId and seatCode are required', 'MISSING_SEAT');
    }

    // Direct booking without hold - atomic hold + confirm in single transaction
    const pnr = generatePNR();
    try {
      const confirmed = await prisma.$transaction(async (tx) => {
        // Clean expired holds for this seat
        await tx.seatReservation.deleteMany({
          where: {
            flightId,
            seatCode,
            status: 'HELD',
            expiresAt: { lte: new Date() },
          },
        });

        // Check if seat is already held (valid) or confirmed
        const existing = await tx.seatReservation.findUnique({
          where: { flightId_seatCode: { flightId, seatCode } },
        });

        if (existing) {
          if (existing.status === 'CONFIRMED') {
            throw new AppError(409, 'Seat is already confirmed', 'SEAT_CONFIRMED');
          }
          if (existing.status === 'HELD' && existing.expiresAt && new Date(existing.expiresAt) > new Date()) {
            throw new AppError(409, 'Seat is already held by another user', 'SEAT_HELD');
          }
        }

        return tx.seatReservation.create({
          data: {
            flightId,
            seatCode,
            passengerName,
            passengerEmail,
            passengerPhone,
            status: 'CONFIRMED',
            pnr,
          },
        });
      });

      const flight = await flightRepository.findById(confirmed.flightId);

      // Send boarding pass email after successful confirmation
      let emailSent = false;
      try {
        emailSent = await sendBoardingPassEmail({
          pnr: confirmed.pnr!,
          passengerName,
          passengerEmail,
          airline: flight!.airline,
          flightNumber: flight!.flightNumber,
          origin: flight!.origin,
          originCode: flight!.originCode,
          destination: flight!.destination,
          destCode: flight!.destCode,
          departureTime: flight!.departureTime,
          seatCode: confirmed.seatCode,
          gate: 'B4',
        });
      } catch {
        // Email failure should not affect booking confirmation
        emailSent = false;
      }

      return {
        pnr: confirmed.pnr!,
        seatCode: confirmed.seatCode,
        flight: {
          id: flight!.id,
          flightNumber: flight!.flightNumber,
          airline: flight!.airline,
          origin: flight!.origin,
          destination: flight!.destination,
          departureTime: flight!.departureTime,
        },
        emailSent,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (error instanceof Error && 'code' in error && (error as { code: string }).code === 'P2002') {
        throw new AppError(409, 'Seat is already reserved or held', 'SEAT_CONFLICT');
      }
      throw error;
    }
  },

  async getBookingByPnr(pnr: string) {
    const booking = await flightRepository.findByPnr(pnr);
    if (!booking) return null;

    return {
      pnr: booking.pnr,
      seatCode: booking.seatCode,
      passengerName: booking.passengerName,
      passengerEmail: booking.passengerEmail,
      passengerPhone: booking.passengerPhone,
      status: booking.status,
      emailSent: false, // Email was sent at booking time; this endpoint is for lookup only
      flight: {
        id: booking.flight.id,
        airline: booking.flight.airline,
        flightNumber: booking.flight.flightNumber,
        origin: booking.flight.origin,
        originCode: booking.flight.originCode,
        destination: booking.flight.destination,
        destCode: booking.flight.destCode,
        departureTime: booking.flight.departureTime,
        duration: booking.flight.duration,
        basePrice: booking.flight.basePrice,
      },
    };
  },
};