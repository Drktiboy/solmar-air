"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bookingController_1 = require("../controllers/bookingController");
const router = (0, express_1.Router)();
router.post('/', bookingController_1.bookingController.createBooking);
router.get('/:pnr', bookingController_1.bookingController.getBooking);
exports.default = router;
//# sourceMappingURL=bookings.js.map