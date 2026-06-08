import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool } from '../config/db';
import { createSlug } from '../utils/slug';
import { sendDatabaseError } from '../utils/errors';

const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().optional().default(''),
  description: z.string().optional().default(''),
  icon: z.string().optional().default('School'),
  is_active: z.coerce.boolean().optional().default(true)
});

function categorySelect(includeInactive: boolean) {
  return `
    SELECT c.*, COUNT(co.id) AS total_courses
    FROM categories c
    LEFT JOIN courses co ON co.category_id = c.id
    ${includeInactive ? '' : 'WHERE c.is_active = TRUE'}
    GROUP BY c.id
    ORDER BY c.name ASC
  `;
}

async function slugExists(slug: string, ignoredId?: number) {
  const params: unknown[] = [slug];
  let sql = 'SELECT id FROM categories WHERE slug = ?';

  if (ignoredId) {
    sql += ' AND id <> ?';
    params.push(ignoredId);
  }

  const [rows] = await pool.query<RowDataPacket[]>(`${sql} LIMIT 1`, params);
  return rows.length > 0;
}

export async function getCategories(_req: Request, res: Response) {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(categorySelect(false));
    return res.json(rows);
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function getAdminCategories(_req: Request, res: Response) {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(categorySelect(true));
    return res.json(rows);
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function createCategory(req: Request, res: Response) {
  const parsed = categorySchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
  }

  const { name, description, icon, is_active } = parsed.data;
  const slug = parsed.data.slug ? createSlug(parsed.data.slug) : createSlug(name);

  try {
    if (await slugExists(slug)) {
      return res.status(409).json({ message: 'Ya existe un registro con ese nombre o slug.', fieldErrors: { slug: 'Ya existe una categoria con ese slug.' } });
    }

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO categories (name, slug, description, icon, is_active) VALUES (?, ?, ?, ?, ?)',
      [name, slug, description, icon, is_active]
    );

    return res.status(201).json({ id: result.insertId, name, slug, description, icon, is_active });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function updateCategory(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID invalido' });

  const parsed = categorySchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
  }

  const { name, description, icon, is_active } = parsed.data;
  const slug = parsed.data.slug ? createSlug(parsed.data.slug) : createSlug(name);

  try {
    if (await slugExists(slug, id)) {
      return res.status(409).json({ message: 'Ya existe un registro con ese nombre o slug.', fieldErrors: { slug: 'Ya existe una categoria con ese slug.' } });
    }

    await pool.query('UPDATE categories SET name = ?, slug = ?, description = ?, icon = ?, is_active = ? WHERE id = ?', [
      name,
      slug,
      description,
      icon,
      is_active,
      id
    ]);

    return res.json({ id, name, slug, description, icon, is_active });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function deleteCategory(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID invalido' });

  try {
    const [[courseCount]] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS total FROM courses WHERE category_id = ?', [id]);

    if (Number(courseCount.total) > 0) {
      return res.status(409).json({ message: 'No se puede eliminar esta categoria porque tiene cursos asociados.' });
    }

    await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    return res.json({ message: 'Categoria eliminada' });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}
