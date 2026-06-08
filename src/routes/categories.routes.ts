import { Router } from 'express';
import {
  createCategory,
  deleteCategory,
  getAdminCategories,
  getCategories,
  updateCategory
} from '../controllers/categories.controller';
import { authMiddleware } from '../middleware/auth';

export const categoriesRoutes = Router();
export const adminCategoriesRoutes = Router();

categoriesRoutes.get('/', getCategories);
categoriesRoutes.post('/', authMiddleware, createCategory);
categoriesRoutes.put('/:id', authMiddleware, updateCategory);
categoriesRoutes.delete('/:id', authMiddleware, deleteCategory);

adminCategoriesRoutes.get('/', authMiddleware, getAdminCategories);
adminCategoriesRoutes.post('/', authMiddleware, createCategory);
adminCategoriesRoutes.put('/:id', authMiddleware, updateCategory);
adminCategoriesRoutes.delete('/:id', authMiddleware, deleteCategory);
