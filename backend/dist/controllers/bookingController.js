"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bookingController = void 0;
const flightService_1 = require("../services/flightService");
const errorHandler_1 = require("../middlewares/errorHandler");
const validation_1 = require("../utils/validation");
exports.bookingController = {
    createBooking: (0, errorHandler_1.asyncHandler)(async (req, res) => {
        const input = validation_1.bookingSchema.parse(req.body);
        const result = await flightService_1.flightService.createBooking(input.holdToken, input.flightId, input.seatCode, input.passengerName, input.passengerEmail, input.passengerPhone);
        res.status(201).json(result);
    }),
    getBooking: (0, errorHandler_1.asyncHandler)(async (req, res) => {
        const pnr = req.params['pnr'];
        const booking = await flightService_1.flightService.getBookingByPnr(pnr.toUpperCase());
        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }
        res.json(booking);
    }),
};
//# sourceMappingURL=bookingController.js.map