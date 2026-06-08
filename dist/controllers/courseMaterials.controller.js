"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPublicCourseMaterials = getPublicCourseMaterials;
exports.getAdminCourseMaterials = getAdminCourseMaterials;
exports.createCourseMaterial = createCourseMaterial;
exports.updateCourseMaterial = updateCourseMaterial;
exports.deleteCourseMaterial = deleteCourseMaterial;
const zod_1 = require("zod");
const db_1 = require("../config/db");
const errors_1 = require("../utils/errors");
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
];
const createMaterialSchema = zod_1.z.object({
    type: zod_1.z.enum(materialTypes).optional().default('sales_page'),
    title: zod_1.z.string().min(1),
    description: zod_1.z.string().optional().nullable().default(null),
    url: zod_1.z.string().url(),
    button_label: zod_1.z.string().optional().default('Ver material'),
    is_public: zod_1.z.coerce.boolean().optional().default(false),
    is_active: zod_1.z.coerce.boolean().optional().default(true),
    sort_order: zod_1.z.coerce.number().int().optional().default(0)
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
async function getPublicCourseMaterials(req, res) {
    const courseId = Number(req.params.id);
    if (!courseId)
        return res.status(400).json({ message: 'ID invÃ¡lido' });
    try {
        const [rows] = await db_1.pool.query(`
      ${materialSelect()}
      WHERE course_id = ? AND is_public = TRUE AND is_active = TRUE
      ORDER BY sort_order ASC, created_at ASC
    `, [courseId]);
        return res.json(rows);
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
async function getAdminCourseMaterials(req, res) {
    const courseId = Number(req.params.id);
    if (!courseId)
        return res.status(400).json({ message: 'ID invÃ¡lido' });
    try {
        const [rows] = await db_1.pool.query(`
      ${materialSelect()}
      WHERE course_id = ?
      ORDER BY sort_order ASC, created_at ASC
    `, [courseId]);
        return res.json(rows);
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
async function createCourseMaterial(req, res) {
    const courseId = Number(req.params.id);
    if (!courseId)
        return res.status(400).json({ message: 'ID invÃ¡lido' });
    const parsed = createMaterialSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
    }
    const data = parsed.data;
    try {
        const [result] = await db_1.pool.query(`INSERT INTO course_materials
      (course_id, type, title, description, url, button_label, is_public, is_active, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
            courseId,
            data.type,
            data.title,
            data.description,
            data.url,
            data.button_label,
            data.is_public,
            data.is_active,
            data.sort_order
        ]);
        return res.status(201).json({ id: result.insertId, course_id: courseId, ...data });
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
async function updateCourseMaterial(req, res) {
    const materialId = Number(req.params.materialId);
    if (!materialId)
        return res.status(400).json({ message: 'ID invÃ¡lido' });
    const parsed = updateMaterialSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: 'Datos invalidos', fieldErrors: parsed.error.flatten().fieldErrors });
    }
    const data = parsed.data;
    const updates = [];
    const params = [];
    for (const [key, value] of Object.entries(data)) {
        updates.push(`${key} = ?`);
        params.push(value);
    }
    params.push(materialId);
    try {
        await db_1.pool.query(`UPDATE course_materials SET ${updates.join(', ')} WHERE id = ?`, params);
        return res.json({ id: materialId, ...data });
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
async function deleteCourseMaterial(req, res) {
    const materialId = Number(req.params.materialId);
    if (!materialId)
        return res.status(400).json({ message: 'ID invÃ¡lido' });
    try {
        await db_1.pool.query('DELETE FROM course_materials WHERE id = ?', [materialId]);
        return res.json({ message: 'Material eliminado' });
    }
    catch (error) {
        return (0, errors_1.sendDatabaseError)(res, error);
    }
}
