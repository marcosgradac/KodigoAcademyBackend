"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
function requiredEnv(key) {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Falta configurar la variable de entorno: ${key}`);
    }
    return value;
}
exports.env = {
    port: Number(process.env.PORT || 4000),
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
    jwtSecret: requiredEnv('JWT_SECRET'),
    adminEmail: requiredEnv('ADMIN_EMAIL'),
    adminPassword: requiredEnv('ADMIN_PASSWORD'),
    mysql: {
        host: requiredEnv('MYSQL_HOST'),
        port: Number(process.env.MYSQL_PORT || 3306),
        user: requiredEnv('MYSQL_USER'),
        password: process.env.MYSQL_PASSWORD || '',
        database: requiredEnv('MYSQL_DATABASE')
    }
};
