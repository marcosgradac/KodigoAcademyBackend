"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCategories = getCategories;
exports.getAdminCategories = getAdminCategories;
exports.createCategory = createCategory;
exports.updateCategory = updateCategory;
exports.deleteCategory = deleteCategory;
const zod_1 = require("zod");
const db_1 = require("../config/db");
const slug_1 = require("../utils/slug");
const errors_1 = require("../utils/errors");
const categorySchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    slug: zod_1.z.string().optional().default(''),
    description: zod_1.z.string().optional().default(''),
    icon: zod_1.z.string().optional().default('School'),
    is_active: zod_1.z.coerce.boolean().optional().default(true)
});
function categorySelect(includeInactive) {
    return `
    SELECT c.*, COUNT(co.id) AS total_courses
    FROM categories c
    LEFT JOIN courses co ON co.category_id = c.id
    ${includeInactive ? '' : 'WHERE c.is_active = TRUE'}
    GROUP BY c.id
    ORDER BY c.name ASC
  `;
}
async function slugExists(slug, ignoredId) {
    const params = [slug];
    let sql = 'SELECT id FROM categories WHERE slug = ?';
    if (ignoredId) {
        sql += ' AND id <> ?';
        params.push(ignoredId);
    }
    const [rows] = await db_1.pool.query(`${sql} LIMIT 1`, params);
    return rows.length > 0;
}
async function getCategories(_req, res) {
    try {
        const [rows] = await db_1.pool.query(categorySelect(false));
        return res.json(rows);
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
async function getAdminCategories(_req, res) {
    try {
        const [rows] = await db_1.pool.query(categorySelect(true));
        return res.json(rows);
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
async function createCategory(req, res) {
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
    }
    const { name, description, icon, is_active } = parsed.data;
    const slug = parsed.data.slug ? (0, slug_1.createSlug)(parsed.data.slug) : (0, slug_1.createSlug)(name);
    try {
        if (await slugExists(slug)) {
            return res.status(409).json({ message: 'Ya existe un registro con ese nombre o slug.', fieldErrors: { slug: 'Ya existe una categoria con ese slug.' } });
        }
        const [result] = await db_1.pool.query('INSERT INTO categories (name, slug, description, icon, is_active) VALUES (?, ?, ?, ?, ?)', [name, slug, description, icon, is_active]);
        return res.status(201).json({ id: result.insertId, name, slug, description, icon, is_active });
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
async function updateCategory(req, res) {
    const id = Number(req.params.id);
    if (!id)
        return res.status(400).json({ message: 'ID invalido' });
    const parsed = categorySchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
    }
    const { name, description, icon, is_active } = parsed.data;
    const slug = parsed.data.slug ? (0, slug_1.createSlug)(parsed.data.slug) : (0, slug_1.createSlug)(name);
    try {
        if (await slugExists(slug, id)) {
            return res.status(409).json({ message: 'Ya existe un registro con ese nombre o slug.', fieldErrors: { slug: 'Ya existe una categoria con ese slug.' } });
        }
        await db_1.pool.query('UPDATE categories SET name = ?, slug = ?, description = ?, icon = ?, is_active = ? WHERE id = ?', [
            name,
            slug,
            description,
            icon,
            is_active,
            id
        ]);
        return res.json({ id, name, slug, description, icon, is_active });
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
async function deleteCategory(req, res) {
    const id = Number(req.params.id);
    if (!id)
        return res.status(400).json({ message: 'ID invalido' });
    try {
        const [[courseCount]] = await db_1.pool.query('SELECT COUNT(*) AS total FROM courses WHERE category_id = ?', [id]);
        if (Number(courseCount.total) > 0) {
            return res.status(409).json({ message: 'No se puede eliminar esta categoria porque tiene cursos asociados.' });
        }
        await db_1.pool.query('DELETE FROM categories WHERE id = ?', [id]);
        return res.json({ message: 'Categoria eliminada' });
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
