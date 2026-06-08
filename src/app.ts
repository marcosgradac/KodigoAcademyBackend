import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import { env } from './config/env';
import { authRoutes } from './routes/auth.routes';
import { adminCategoriesRoutes, categoriesRoutes } from './routes/categories.routes';
import { courseMaterialsRoutes } from './routes/courseMaterials.routes';
import { coursesRoutes } from './routes/courses.routes';
import { mapDatabaseError } from './utils/errors';

export const app = express();

app.use(cors({ origin: env.frontendUrl, credentials: true }));
app.use(express.json({ limit: '2mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'Kodigo Academy Backend' });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/admin/categories', adminCategoriesRoutes);
app.use('/api/courses', coursesRoutes);
app.use('/api', courseMaterialsRoutes);

app.use((_req, res) => {
  res.status(404).json({ message: 'Ruta no encontrada' });
});

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  const mapped = mapDatabaseError(error);
  res.status(mapped.status).json({
    message: mapped.message,
    ...(mapped.fieldErrors ? { fieldErrors: mapped.fieldErrors } : {})
  });
});
