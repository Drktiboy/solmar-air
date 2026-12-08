"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flightRepository = void 0;
const client_1 = require("@prisma/client");
const prisma = new client_1.PrismaClient();
exports.flightRepository = {
    async findAll(filters) {
        const where = {};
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
    async findById(id) {
        return prisma.flight.findUnique({ where: { id } });
    },
    async findByIdWithSeats(id) {
        return prisma.flight.findUnique({
            where: { id },
            include: { seats: true },
        });
    },
    async getSeatReservations(flightId) {
        return prisma.seatReservation.findMany({
            where: { flightId },
        });
    },
    async cleanupExpiredHolds(flightId) {
        const result = await prisma.seatReservation.deleteMany({
            where: {
                flightId,
                status: 'HELD',
                expiresAt: { lte: new Date() },
            },
        });
        return result.count;
    },
    async holdSeat(flightId, seatCode, passengerName, passengerEmail, passengerPhone, holdToken, expiresAt) {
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
    async confirmBooking(holdToken, pnr) {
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
    async findByHoldToken(holdToken) {
        return prisma.seatReservation.findUnique({
            where: { holdToken },
            include: { flight: true },
        });
    },
    async findByPnr(pnr) {
        return prisma.seatReservation.findUnique({
            where: { pnr },
            include: { flight: true },
        });
    },
    async findConfirmedByHoldToken(holdToken) {
        return prisma.seatReservation.findFirst({
            where: {
                holdToken: { equals: holdToken },
                status: 'CONFIRMED',
            },
        });
    },
};
//# sourceMappingURL=flightRepository.js.map