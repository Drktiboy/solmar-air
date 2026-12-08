import { Router } from 'express';
import { bookingController } from '../controllers/bookingController';

const router = Router();

router.post('/', bookingController.createBooking);
router.get('/:pnr', bookingController.getBooking);

export default router;