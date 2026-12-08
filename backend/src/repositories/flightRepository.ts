import { PrismaClient, Flight, SeatReservation, Prisma } from '@prisma/client';

const prisma = new PrismaClient();

export const flightRepository = {
  async findAll(filters?: { origin?: string; destination?: string; date?: Date }): Promise<Flight[]> {
    const where: Prisma.FlightWhereInput = {};

    if (filters?.origin) {
      where.originCode = filters.origin.toUpperCase();
    }
    if (filters?.destination) {
      where.destCode = filters.destination.toUpperCase();
    }
    if (filters?.date) {
      const startOfDay = new Date(filters.date);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(filters.date);
      endOfDay.setUTCHours(23, 59, 59, 999);
      where.departureTime = { gte: startOfDay, lte: endOfDay };
    }

    return prisma.flight.findMany({
      where,
      orderBy: { departureTime: 'asc' },
    });
  },

  async findById(id: string): Promise<Flight | null> {
    return prisma.flight.findUnique({ where: { id } });
  },

  async findByIdWithSeats(id: string): Promise<(Flight & { seats: SeatReservation[] }) | null> {
    return prisma.flight.findUnique({
      where: { id },
      include: { seats: true },
    });
  },

  async getSeatReservations(flightId: string): Promise<SeatReservation[]> {
    return prisma.seatReservation.findMany({
      where: { flightId },
    });
  },

  async cleanupExpiredHolds(flightId: string): Promise<number> {
    const result = await prisma.seatReservation.deleteMany({
      where: {
        flightId,
        status: 'HELD',
        expiresAt: { lte: new Date() },
      },
    });
    return result.count;
  },

  async holdSeat(
    flightId: string,
    seatCode: string,
    passengerName: string,
    passengerEmail: string,
    passengerPhone: string | undefined,
    holdToken: string,
    expiresAt: Date
  ): Promise<SeatReservation> {
    return prisma.seatReservation.create({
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
  },

  async confirmBooking(
    holdToken: string,
    pnr: string
  ): Promise<SeatReservation | null> {
    return prisma.seatReservation.update({
      where: { holdToken },
      data: {
        status: 'CONFIRMED',
        pnr,
        holdToken: null,
        expiresAt: null,
      },
    });
  },

  async findByHoldToken(holdToken: string): Promise<SeatReservation | null> {
    return prisma.seatReservation.findUnique({
      where: { holdToken },
      include: { flight: true },
    });
  },

  async findByPnr(pnr: string): Promise<(SeatReservation & { flight: Flight }) | null> {
    return prisma.seatReservation.findUnique({
      where: { pnr },
      include: { flight: true },
    });
  },

  async findConfirmedByHoldToken(holdToken: string): Promise<SeatReservation | null> {
    return prisma.seatReservation.findFirst({
      where: {
        holdToken: { equals: holdToken },
        status: 'CONFIRMED',
      },
    });
  },
};