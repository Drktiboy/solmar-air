import { Router } from 'express';
import { flightController } from '../controllers/flightController';

const router = Router();

router.get('/', flightController.getFlights);
router.get('/:id/seats', flightController.getFlightSeats);
router.post('/:id/seats/hold', flightController.holdSeat);

export default router;