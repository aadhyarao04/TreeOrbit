import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import userRoutes from './routes/userRoutes.js';
import treeRoutes from './routes/treeRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import adoptionRoutes from './routes/adoptionRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import maintenanceRoutes from './routes/maintenanceRoutes.js';
import { notFound, errorHandler } from './middlewares/errorMiddleware.js';
import { validateEnvironment } from './config/env.js';
import { connectDB } from './config/db.js';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

dotenv.config();

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS || (process.env.NODE_ENV === 'production'
  ? ''
  : 'http://localhost:5173,http://127.0.0.1:5173'))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
}));
app.use(express.json({ limit: '1mb', strict: false }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use('/uploads', express.static(fileURLToPath(new URL('./uploads/', import.meta.url)), {
  dotfiles: 'deny',
  index: false,
  fallthrough: false,
}));

// Routes
app.use('/api/users', userRoutes);
app.use('/api/trees', treeRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/adoptions', adoptionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/maintenance', maintenanceRoutes);

app.get('/api/health', (req, res) => {
  const databaseReady = mongoose.connection.readyState === 1;
  res.status(databaseReady ? 200 : 503).json({
    status: databaseReady ? 'ok' : 'unavailable',
    database: databaseReady ? 'connected' : 'disconnected',
  });
});

// Error Handling Middlewares
app.use(notFound);
app.use(errorHandler);

export const startServer = async () => {
  const config = validateEnvironment();
  await connectDB(config.mongoUri);

  return app.listen(config.port, () => {
    console.log(`Server running in ${config.nodeEnv} mode on port ${config.port}`);
  });
};

export default app;

const isMainModule = process.argv[1]
  && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  startServer().catch((error) => {
    console.error(`Server startup failed: ${error.message}`);
    process.exitCode = 1;
  });
}
