"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const env_1 = require("./config/env");
const auth_routes_1 = require("./routes/auth.routes");
const categories_routes_1 = require("./routes/categories.routes");
const courseMaterials_routes_1 = require("./routes/courseMaterials.routes");
const courses_routes_1 = require("./routes/courses.routes");
const errors_1 = require("./utils/errors");
exports.app = (0, express_1.default)();
exports.app.use((0, cors_1.default)({ origin: env_1.env.frontendUrl, credentials: true }));
exports.app.use(express_1.default.json({ limit: '2mb' }));
exports.app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', app: 'Kodigo Academy Backend' });
});
exports.app.use('/api/auth', auth_routes_1.authRoutes);
exports.app.use('/api/categories', categories_routes_1.categoriesRoutes);
exports.app.use('/api/admin/categories', categories_routes_1.adminCategoriesRoutes);
exports.app.use('/api/courses', courses_routes_1.coursesRoutes);
exports.app.use('/api', courseMaterials_routes_1.courseMaterialsRoutes);
exports.app.use((_req, res) => {
    res.status(404).json({ message: 'Ruta no encontrada' });
});
exports.app.use((error, _req, res, _next) => {
    console.error(error);
    const mapped = (0, errors_1.mapDatabaseError)(error);
    res.status(mapped.status).json({
        message: mapped.message,
        ...(mapped.fieldErrors ? { fieldErrors: mapped.fieldErrors } : {})
    });
});
