import type { NextFunction, Request, Response } from 'express';
import { getStoreSettings } from '../db/catalog.ts';
import { verifyAdminToken } from '../lib/adminAuth.ts';

export interface AuthRequest extends Request {
  adminSession?: {
    username: string;
  };
}

export const requireAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Não autorizado: sessão ausente.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const settings = await getStoreSettings();
    const verified = verifyAdminToken(
      token,
      settings.adminSessionSecret,
      settings.adminTokenVersion
    );

    if (!verified) {
      return res.status(401).json({ error: 'Sessão expirada ou inválida. Faça login novamente.' });
    }

    req.adminSession = {
      username: verified.username,
    };
    next();
  } catch (error) {
    console.error('Error verifying admin session token:', error);
    return res.status(401).json({ error: 'Não autorizado: falha ao validar sessão.' });
  }
};
