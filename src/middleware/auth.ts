import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export type JwtPayload = {
  email: string;
  role: 'admin';
};

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No autorizado' });
  }

  const token = header.replace('Bearer ', '');

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as JwtPayload;
    if (decoded.role !== 'admin') {
      return res.status(403).json({ message: 'Acceso denegado' });
    }
    return next();
  } catch {
    return res.status(401).json({ message: 'Token inválido o vencido' });
  }
}
