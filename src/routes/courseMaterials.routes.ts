import { Router } from 'express';
import {
  createCourseMaterial,
  deleteCourseMaterial,
  getAdminCourseMaterials,
  getPublicCourseMaterials,
  updateCourseMaterial
} from '../controllers/courseMaterials.controller';
import { authMiddleware } from '../middleware/auth';

export const courseMaterialsRoutes = Router();

courseMaterialsRoutes.get('/courses/:id/materials', getPublicCourseMaterials);
courseMaterialsRoutes.get('/admin/courses/:id/materials', authMiddleware, getAdminCourseMaterials);
courseMaterialsRoutes.post('/admin/courses/:id/materials', authMiddleware, createCourseMaterial);
courseMaterialsRoutes.put('/admin/course-materials/:materialId', authMiddleware, updateCourseMaterial);
courseMaterialsRoutes.delete('/admin/course-materials/:materialId', authMiddleware, deleteCourseMaterial);
