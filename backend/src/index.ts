import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import flightsRouter from './routes/flights';
import bookingsRouter from './routes/bookings';
import { errorHandler } from './middlewares/errorHandler';

const app = express();
const PORT = process.env['PORT'] || 3001;

app.use(cors());
app.use(express.json());

app.use('/api/flights', flightsRouter);
app.use('/api/bookings', bookingsRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

export default app;