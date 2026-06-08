import { Router } from 'express';
import {
  createCourse,
  deleteCourse,
  getCourseById,
  getCourseBySlug,
  getCourses,
  getStats,
  redirectToHotmart,
  updateCourse
} from '../controllers/courses.controller';
import { authMiddleware } from '../middleware/auth';

export const coursesRoutes = Router();

coursesRoutes.get('/', getCourses);
coursesRoutes.get('/stats', authMiddleware, getStats);
coursesRoutes.get('/:id/redirect', redirectToHotmart);
coursesRoutes.get('/slug/:slug', getCourseBySlug);
coursesRoutes.get('/:id', authMiddleware, getCourseById);
coursesRoutes.post('/', authMiddleware, createCourse);
coursesRoutes.put('/:id', authMiddleware, updateCourse);
coursesRoutes.delete('/:id', authMiddleware, deleteCourse);
