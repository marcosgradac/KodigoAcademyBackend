import { Request, Response } from 'express';
import { ResultSetHeader, RowDataPacket } from 'mysql2';
import { z } from 'zod';
import { pool } from '../config/db';
import { createSlug } from '../utils/slug';
import { sendDatabaseError } from '../utils/errors';

const optionalUrl = z.preprocess(
  (value) => (value === '' || value === null ? undefined : value),
  z.string().url().optional()
);

const courseSchema = z.object({
  title: z.string().min(3),
  short_description: z.string().min(10),
  description: z.string().min(20),
  category_id: z.coerce.number().int().positive(),
  level: z.enum(['Principiante', 'Intermedio', 'Avanzado', 'Todos los niveles']).default('Principiante'),
  platform: z.enum(['coursera', 'edx', 'udemy', 'hotmart', 'kiwify', 'other']).optional().default('hotmart'),
  affiliate_url: optionalUrl,
  external_product_url: optionalUrl,
  price_label: z.string().optional().default('Ver precio en la plataforma'),
  image_url: z.string().optional().default(''),
  hotmart_url: optionalUrl,
  hotmart_link: optionalUrl,
  quality_score: z.coerce.number().int().min(1).max(5).optional().default(3),
  is_verified: z.coerce.boolean().optional().default(false),
  is_recommended: z.coerce.boolean().optional().default(false),
  last_updated_year: z.preprocess(
    (value) => (value === '' || value === null ? undefined : value),
    z.coerce.number().int().min(2000).max(2100).optional()
  ),
  status: z.enum(['active', 'hidden', 'rejected']).optional(),
  is_featured: z.coerce.boolean().optional().default(false),
  is_active: z.coerce.boolean().optional().default(true)
}).refine((data) => data.affiliate_url || data.hotmart_url || data.hotmart_link || data.external_product_url, {
  message: 'Debe cargar al menos un link del curso',
  path: ['affiliate_url']
});

function courseSelect() {
  return `
    SELECT
      co.*,
      co.hotmart_url AS hotmart_link,
      ca.name AS category_name,
      ca.slug AS category_slug,
      ca.icon AS category_icon
    FROM courses co
    INNER JOIN categories ca ON ca.id = co.category_id
  `;
}

export async function getCourses(req: Request, res: Response) {
  const search = String(req.query.search || '').trim();
  const category = String(req.query.category || '').trim();
  const featured = String(req.query.featured || '').trim();
  const includeInactive = String(req.query.includeInactive || '').trim() === 'true';

  const where: string[] = [];
  const params: unknown[] = [];

  if (!includeInactive) {
    where.push("co.status = 'active'");
    where.push('co.is_active = TRUE');
  }

  if (search) {
    where.push('(co.title LIKE ? OR co.short_description LIKE ? OR co.description LIKE ?)');
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (category && category !== 'todas') {
    where.push('ca.slug = ?');
    params.push(category);
  }

  if (featured === 'true') {
    where.push('co.is_featured = TRUE');
  }

  const sql = `
    ${courseSelect()}
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY co.is_featured DESC, co.created_at DESC
  `;

  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  return res.json(rows);
}

export async function getCourseBySlug(req: Request, res: Response) {
  const { slug } = req.params;
  const [rows] = await pool.query<RowDataPacket[]>(
    `${courseSelect()} WHERE co.slug = ? AND co.status = 'active' AND co.is_active = TRUE LIMIT 1`,
    [slug]
  );

  if (!rows.length) {
    return res.status(404).json({ message: 'Curso no encontrado' });
  }

  return res.json(rows[0]);
}

export async function getCourseById(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID inválido' });

  const [rows] = await pool.query<RowDataPacket[]>(`${courseSelect()} WHERE co.id = ? LIMIT 1`, [id]);

  if (!rows.length) {
    return res.status(404).json({ message: 'Curso no encontrado' });
  }

  return res.json(rows[0]);
}

export async function createCourse(req: Request, res: Response) {
  const parsed = courseSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
  }

  const data = parsed.data;
  const slug = createSlug(data.title);
  const status = data.status || (data.is_active ? 'active' : 'hidden');
  const isActive = status === 'active';
  const affiliateUrl = data.affiliate_url || data.hotmart_url || data.hotmart_link || data.external_product_url || null;
  const hotmartUrl = data.hotmart_url || data.hotmart_link || affiliateUrl;

  try {
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO courses
    (
      title, slug, short_description, description, category_id, level, platform, affiliate_url,
      external_product_url, price_label, image_url, hotmart_url, quality_score, is_verified,
      is_recommended, last_updated_year, status, is_featured, is_active
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title,
      slug,
      data.short_description,
      data.description,
      data.category_id,
      data.level,
      data.platform,
      affiliateUrl,
      data.external_product_url || null,
      data.price_label,
      data.image_url,
      hotmartUrl,
      data.quality_score,
      data.is_verified,
      data.is_recommended,
      data.last_updated_year || null,
      status,
      data.is_featured,
      isActive
    ]
    );

    return res.status(201).json({ id: result.insertId, slug, ...data, affiliate_url: affiliateUrl, hotmart_url: hotmartUrl, status, is_active: isActive });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function updateCourse(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID inválido' });

  const parsed = courseSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
  }

  const data = parsed.data;
  const slug = createSlug(data.title);
  const status = data.status || (data.is_active ? 'active' : 'hidden');
  const isActive = status === 'active';
  const affiliateUrl = data.affiliate_url || data.hotmart_url || data.hotmart_link || data.external_product_url || null;
  const hotmartUrl = data.hotmart_url || data.hotmart_link || affiliateUrl;

  try {
    await pool.query(
      `UPDATE courses SET
      title = ?, slug = ?, short_description = ?, description = ?, category_id = ?, level = ?,
      platform = ?, affiliate_url = ?, external_product_url = ?, price_label = ?, image_url = ?,
      hotmart_url = ?, quality_score = ?, is_verified = ?, is_recommended = ?, last_updated_year = ?,
      status = ?, is_featured = ?, is_active = ?
    WHERE id = ?`,
    [
      data.title,
      slug,
      data.short_description,
      data.description,
      data.category_id,
      data.level,
      data.platform,
      affiliateUrl,
      data.external_product_url || null,
      data.price_label,
      data.image_url,
      hotmartUrl,
      data.quality_score,
      data.is_verified,
      data.is_recommended,
      data.last_updated_year || null,
      status,
      data.is_featured,
      isActive,
      id
    ]
    );

    return res.json({ id, slug, ...data, affiliate_url: affiliateUrl, hotmart_url: hotmartUrl, status, is_active: isActive });
  } catch (error) {
    return sendDatabaseError(res, error);
  }
}

export async function deleteCourse(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ message: 'ID inválido' });

  await pool.query('DELETE FROM courses WHERE id = ?', [id]);
  return res.json({ message: 'Curso eliminado' });
}

export async function redirectToHotmart(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!id) return res.status(400).send('ID inválido');

  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT id, affiliate_url, hotmart_url FROM courses WHERE id = ? AND status = 'active' AND is_active = TRUE LIMIT 1",
    [id]
  );

  if (!rows.length) {
    return res.status(404).send('Curso no encontrado');
  }

  const targetUrl = rows[0].affiliate_url || rows[0].hotmart_url;
  if (!targetUrl) {
    return res.status(404).send('Link del curso no disponible');
  }

  await pool.query('UPDATE courses SET click_count = click_count + 1 WHERE id = ?', [id]);
  await pool.query('INSERT INTO course_clicks (course_id, user_agent, ip_address) VALUES (?, ?, ?)', [
    id,
    req.headers['user-agent'] || '',
    req.ip
  ]);

  return res.redirect(targetUrl);
}

export async function getStats(_req: Request, res: Response) {
  const [[totals]] = await pool.query<RowDataPacket[]>(`
    SELECT
      (SELECT COUNT(*) FROM courses) AS total_courses,
      (SELECT COUNT(*) FROM courses WHERE status = 'active' AND is_active = TRUE) AS active_courses,
      (SELECT COUNT(*) FROM categories) AS total_categories,
      (SELECT COALESCE(SUM(click_count), 0) FROM courses) AS total_clicks
  `);

  const [topCourses] = await pool.query<RowDataPacket[]>(`
    SELECT co.id, co.title, co.slug, co.click_count, ca.name AS category_name
    FROM courses co
    INNER JOIN categories ca ON ca.id = co.category_id
    ORDER BY co.click_count DESC, co.created_at DESC
    LIMIT 5
  `);

  const [topCategories] = await pool.query<RowDataPacket[]>(`
    SELECT ca.name, ca.slug, COUNT(cc.id) AS clicks
    FROM categories ca
    INNER JOIN courses co ON co.category_id = ca.id
    LEFT JOIN course_clicks cc ON cc.course_id = co.id
    GROUP BY ca.id
    ORDER BY clicks DESC
    LIMIT 5
  `);

  return res.json({ totals, topCourses, topCategories });
}
