import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import routes from './routes/index.js';
import { csrf, errorHandler } from './middlewares/common.js';

const app = express();
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
	.split(',')
	.map((origin) => origin.trim())
	.filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 600 }));
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());
app.use(csrf);
app.use('/api', routes);
app.use((req, res) => res.status(404).json({ message: 'Not found' }));
app.use(errorHandler);
export default app;
