import express from 'express';
import cors from 'cors';
import router from './routes/api';
import { errorHandler } from './middleware/errorHandler';

const app = express();

// Middlewares
app.use(cors({
  origin: true,
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health Check
app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'TatvaCRM API',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api', router);

// Error Handling Middleware
app.use(errorHandler);

export default app;
