"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const flightController_1 = require("../controllers/flightController");
const router = (0, express_1.Router)();
router.get('/', flightController_1.flightController.getFlights);
router.get('/:id/seats', flightController_1.flightController.getFlightSeats);
router.post('/:id/seats/hold', flightController_1.flightController.holdSeat);
exports.default = router;
//# sourceMappingURL=flights.js.map