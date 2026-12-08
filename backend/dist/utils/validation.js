"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flightQuerySchema = exports.bookingSchema = exports.holdSeatSchema = void 0;
const zod_1 = require("zod");
exports.holdSeatSchema = zod_1.z.object({
    seatCode: zod_1.z.string().min(1).max(4).regex(/^\d+[A-F]$/),
    passengerName: zod_1.z.string().min(1).max(100),
    passengerEmail: zod_1.z.string().email(),
    passengerPhone: zod_1.z.string().max(20).optional(),
});
exports.bookingSchema = zod_1.z.object({
    holdToken: zod_1.z.string().optional(),
    flightId: zod_1.z.string().cuid().optional(),
    seatCode: zod_1.z.string().min(1).max(4).regex(/^\d+[A-F]$/).optional(),
    passengerName: zod_1.z.string().min(1).max(100),
    passengerEmail: zod_1.z.string().email(),
    passengerPhone: zod_1.z.string().max(20).optional(),
}).refine((data) => data.holdToken || (data.flightId && data.seatCode), {
    message: 'Either holdToken or both flightId and seatCode are required',
    path: ['holdToken'],
});
exports.flightQuerySchema = zod_1.z.object({
    origin: zod_1.z.string().optional(),
    destination: zod_1.z.string().optional(),
    date: zod_1.z.string().datetime().optional(),
});
//# sourceMappingURL=validation.js.map