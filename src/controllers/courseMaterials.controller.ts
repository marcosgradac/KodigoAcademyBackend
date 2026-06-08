import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool } from '../config/db';
import { sendDatabaseError } from '../utils/errors';

const materialTypes = [
  'sales_page',
  'product_page',
  'checkout',
  'banner',
  'image',
  'video',
  'pdf',
  'copy',
  'qr',
  'other'
] as const;

const createMaterialSchema = z.object({
  type: z.enum(materialTypes).optional().default('sales_page'),
  title: z.string().min(1),
  description: z.string().optional().nullable().default(null),
  url: z.string().url(),
  button_label: z.string().optional().default('Ver material'),
  is_public: z.coerce.boolean().optional().default(false),
  is_active: z.coerce.boolean().optional().default(true),
  sort_order: z.coerce.number().int().optional().default(0)
});

const updateMaterialSchema = createMaterialSchema.partial().refine((data) => Object.keys(data).length > 0, {
  message: 'Debe enviar al menos un campo para actualizar'
});

function materialSelect() {
  return `
    SELECT
      id,
      course_id,
      type,
      title,
      description,
      url,
      button_label,
      is_public,
      is_active,
      sort_order,
      created_at,
      updated_at
    FROM course_materials
  `;
}

export async function getPublicCourseMaterials(req: Request, res: Response) {
  const courseId = Number(req.params.id);
  if (!courseId) return res.status(400).json({ message: 'ID invÃ¡lido' });

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `
      ${materialSelect()}
      WHERE course_id = ? AND is_public = TRUE AND is_active = TRUE
      ORDER BY sort_order ASC, created_at ASC
    `,
      [courseId]
    );

    return res.json(rows);
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function getAdminCourseMaterials(req: Request, res: Response) {
  const courseId = Number(req.params.id);
  if (!courseId) return res.status(400).json({ message: 'ID invÃ¡lido' });

  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `
      ${materialSelect()}
      WHERE course_id = ?
      ORDER BY sort_order ASC, created_at ASC
    `,
      [courseId]
    );

    return res.json(rows);
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function createCourseMaterial(req: Request, res: Response) {
  const courseId = Number(req.params.id);
  if (!courseId) return res.status(400).json({ message: 'ID invÃ¡lido' });

  const parsed = createMaterialSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
  }

  const data = parsed.data;

  try {
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO course_materials
      (course_id, type, title, description, url, button_label, is_public, is_active, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        courseId,
        data.type,
        data.title,
        data.description,
        data.url,
        data.button_label,
        data.is_public,
        data.is_active,
        data.sort_order
      ]
    );

    return res.status(201).json({ id: result.insertId, course_id: courseId, ...data });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function updateCourseMaterial(req: Request, res: Response) {
  const materialId = Number(req.params.materialId);
  if (!materialId) return res.status(400).json({ message: 'ID invÃ¡lido' });

  const parsed = updateMaterialSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
  }

  const data = parsed.data;
  const updates: string[] = [];
  const params: unknown[] = [];

  for (const [key, value] of Object.entries(data)) {
    updates.push(`${key} = ?`);
    params.push(value);
  }

  params.push(materialId);

  try {
    await pool.query(`UPDATE course_materials SET ${updates.join(', ')} WHERE id = ?`, params);

    return res.json({ id: materialId, ...data });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function deleteCourseMaterial(req: Request, res: Response) {
  const materialId = Number(req.params.materialId);
  if (!materialId) return res.status(400).json({ message: 'ID invÃ¡lido' });

  try {
    await pool.query('DELETE FROM course_materials WHERE id = ?', [materialId]);
    return res.json({ message: 'Material eliminado' });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}
