import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ message: 'Datos inválidos' });
  }

  const { email, password } = parsed.data;

  if (email !== env.adminEmail || password !== env.adminPassword) {
    return res.status(401).json({ message: 'Email o contraseña incorrectos' });
  }

  const token = jwt.sign({ email, role: 'admin' }, env.jwtSecret, { expiresIn: '7d' });

  return res.json({
    token,
    admin: {
      email,
      role: 'admin'
    }
  });
}
