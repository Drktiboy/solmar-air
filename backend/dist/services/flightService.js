"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flightService = void 0;
const client_1 = require("@prisma/client");
const flightRepository_1 = require("../repositories/flightRepository");
const pnr_1 = require("../utils/pnr");
const seatMap_1 = require("../utils/seatMap");
const errorHandler_1 = require("../middlewares/errorHandler");
const emailService_1 = require("./emailService");
const prisma = new client_1.PrismaClient();
const HOLD_DURATION_MS = 5 * 60 * 1000; // 5 minutes
exports.flightService = {
    async getFlights(filters) {
        return flightRepository_1.flightRepository.findAll(filters);
    },
    async getFlightWithSeats(flightId) {
        const flight = await flightRepository_1.flightRepository.findByIdWithSeats(flightId);
        if (!flight)
            return null;
        await flightRepository_1.flightRepository.cleanupExpiredHolds(flightId);
        const freshFlight = await flightRepository_1.flightRepository.findByIdWithSeats(flightId);
        if (!freshFlight)
            return null;
        const seats = (0, seatMap_1.buildSeatMap)(freshFlight.totalRows, freshFlight.seatColumns, freshFlight.seats);
        const cabinLayout = (() => {
            const cols = freshFlight.seatColumns.split('-');
            const startCol = cols[0];
            const endCol = cols[1];
            if (!startCol || !endCol)
                return { left: [], right: [] };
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
    async holdSeat(flightId, seatCode, passengerName, passengerEmail, passengerPhone) {
        const flight = await flightRepository_1.flightRepository.findById(flightId);
        if (!flight) {
            throw new errorHandler_1.AppError(404, 'Flight not found', 'FLIGHT_NOT_FOUND');
        }
        const holdToken = (0, pnr_1.generateHoldToken)();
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
                        throw new errorHandler_1.AppError(409, 'Seat is already confirmed', 'SEAT_CONFIRMED');
                    }
                    if (existing.status === 'HELD' && existing.expiresAt && new Date(existing.expiresAt) > new Date()) {
                        throw new errorHandler_1.AppError(409, 'Seat is already held by another user', 'SEAT_HELD');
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
        }
        catch (error) {
            if (error instanceof errorHandler_1.AppError)
                throw error;
            if (error instanceof Error && 'code' in error && error.code === 'P2002') {
                throw new errorHandler_1.AppError(409, 'Seat is already reserved or held', 'SEAT_CONFLICT');
            }
            throw error;
        }
        return {
            holdToken,
            expiresAt,
            seat: { seatCode, state: 'HELD', holdToken, expiresAt },
        };
    },
    async createBooking(holdToken, flightId, seatCode, passengerName, passengerEmail, passengerPhone) {
        if (holdToken) {
            // Idempotency: check if this holdToken already has a confirmed booking
            const existingConfirmed = await flightRepository_1.flightRepository.findConfirmedByHoldToken(holdToken);
            if (existingConfirmed) {
                const flight = await flightRepository_1.flightRepository.findById(existingConfirmed.flightId);
                return {
                    pnr: existingConfirmed.pnr,
                    seatCode: existingConfirmed.seatCode,
                    flight: {
                        id: flight.id,
                        flightNumber: flight.flightNumber,
                        airline: flight.airline,
                        origin: flight.origin,
                        destination: flight.destination,
                        departureTime: flight.departureTime,
                    },
                    emailSent: false,
                };
            }
            const held = await flightRepository_1.flightRepository.findByHoldToken(holdToken);
            if (!held) {
                throw new errorHandler_1.AppError(409, 'Invalid or expired hold token', 'INVALID_HOLD_TOKEN');
            }
            if (held.status !== 'HELD') {
                throw new errorHandler_1.AppError(409, 'Seat is no longer held', 'SEAT_NOT_HELD');
            }
            if (held.expiresAt && new Date(held.expiresAt) <= new Date()) {
                throw new errorHandler_1.AppError(409, 'Hold has expired', 'HOLD_EXPIRED');
            }
            const pnr = (0, pnr_1.generatePNR)();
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
            const flight = await flightRepository_1.flightRepository.findById(confirmed.flightId);
            // Send boarding pass email after successful confirmation
            let emailSent = false;
            try {
                emailSent = await (0, emailService_1.sendBoardingPassEmail)({
                    pnr: confirmed.pnr,
                    passengerName,
                    passengerEmail,
                    airline: flight.airline,
                    flightNumber: flight.flightNumber,
                    origin: flight.origin,
                    originCode: flight.originCode,
                    destination: flight.destination,
                    destCode: flight.destCode,
                    departureTime: flight.departureTime,
                    seatCode: confirmed.seatCode,
                    gate: 'B4',
                });
            }
            catch {
                // Email failure should not affect booking confirmation
                emailSent = false;
            }
            return {
                pnr: confirmed.pnr,
                seatCode: confirmed.seatCode,
                flight: {
                    id: flight.id,
                    flightNumber: flight.flightNumber,
                    airline: flight.airline,
                    origin: flight.origin,
                    destination: flight.destination,
                    departureTime: flight.departureTime,
                },
                emailSent,
            };
        }
        if (!flightId || !seatCode) {
            throw new errorHandler_1.AppError(400, 'Either holdToken or both flightId and seatCode are required', 'MISSING_SEAT');
        }
        // Direct booking without hold - atomic hold + confirm in single transaction
        const pnr = (0, pnr_1.generatePNR)();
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
                        throw new errorHandler_1.AppError(409, 'Seat is already confirmed', 'SEAT_CONFIRMED');
                    }
                    if (existing.status === 'HELD' && existing.expiresAt && new Date(existing.expiresAt) > new Date()) {
                        throw new errorHandler_1.AppError(409, 'Seat is already held by another user', 'SEAT_HELD');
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
            const flight = await flightRepository_1.flightRepository.findById(confirmed.flightId);
            // Send boarding pass email after successful confirmation
            let emailSent = false;
            try {
                emailSent = await (0, emailService_1.sendBoardingPassEmail)({
                    pnr: confirmed.pnr,
                    passengerName,
                    passengerEmail,
                    airline: flight.airline,
                    flightNumber: flight.flightNumber,
                    origin: flight.origin,
                    originCode: flight.originCode,
                    destination: flight.destination,
                    destCode: flight.destCode,
                    departureTime: flight.departureTime,
                    seatCode: confirmed.seatCode,
                    gate: 'B4',
                });
            }
            catch {
                // Email failure should not affect booking confirmation
                emailSent = false;
            }
            return {
                pnr: confirmed.pnr,
                seatCode: confirmed.seatCode,
                flight: {
                    id: flight.id,
                    flightNumber: flight.flightNumber,
                    airline: flight.airline,
                    origin: flight.origin,
                    destination: flight.destination,
                    departureTime: flight.departureTime,
                },
                emailSent,
            };
        }
        catch (error) {
            if (error instanceof errorHandler_1.AppError)
                throw error;
            if (error instanceof Error && 'code' in error && error.code === 'P2002') {
                throw new errorHandler_1.AppError(409, 'Seat is already reserved or held', 'SEAT_CONFLICT');
            }
            throw error;
        }
    },
    async getBookingByPnr(pnr) {
        const booking = await flightRepository_1.flightRepository.findByPnr(pnr);
        if (!booking)
            return null;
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
//# sourceMappingURL=flightService.js.map