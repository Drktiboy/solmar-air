"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flightController = void 0;
const flightService_1 = require("../services/flightService");
const errorHandler_1 = require("../middlewares/errorHandler");
const validation_1 = require("../utils/validation");
exports.flightController = {
    getFlights: (0, errorHandler_1.asyncHandler)(async (req, res) => {
        const query = validation_1.flightQuerySchema.parse(req.query);
        const filters = {};
        if (query.origin)
            filters.origin = query.origin;
        if (query.destination)
            filters.destination = query.destination;
        if (query.date)
            filters.date = new Date(query.date);
        const flights = await flightService_1.flightService.getFlights(filters);
        res.json(flights);
    }),
    getFlightSeats: (0, errorHandler_1.asyncHandler)(async (req, res) => {
        const id = req.params['id'];
        const result = await flightService_1.flightService.getFlightWithSeats(id);
        if (!result) {
            return res.status(404).json({ error: 'Flight not found' });
        }
        res.json(result);
    }),
    holdSeat: (0, errorHandler_1.asyncHandler)(async (req, res) => {
        const id = req.params['id'];
        const input = validation_1.holdSeatSchema.parse(req.body);
        const result = await flightService_1.flightService.holdSeat(id, input.seatCode, input.passengerName, input.passengerEmail, input.passengerPhone);
        res.status(201).json(result);
    }),
};
//# sourceMappingURL=flightController.js.map