"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const env_1 = require("../config/env");
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(1)
});
function login(req, res) {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
        return res.status(400).json({ message: 'Datos inválidos' });
    }
    const { email, password } = parsed.data;
    if (email !== env_1.env.adminEmail || password !== env_1.env.adminPassword) {
        return res.status(401).json({ message: 'Email o contraseña incorrectos' });
    }
    const token = jsonwebtoken_1.default.sign({ email, role: 'admin' }, env_1.env.jwtSecret, { expiresIn: '7d' });
    return res.json({
        token,
        admin: {
            email,
            role: 'admin'
        }
    });
}
