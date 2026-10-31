import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Types } from 'mongoose';

export interface AuthUser {
  id: string;
  tenantId: string;
  role: 'ADMIN' | 'SALES_REP';
  name: string;
  email: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
  tenantId?: Types.ObjectId;
}

export const authenticate = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
    return;
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET || 'supersecret_tatvacrm_jwt_key_2026_dev';

  try {
    const decoded = jwt.verify(token, secret) as AuthUser;
    req.user = decoded;
    req.tenantId = new Types.ObjectId(decoded.tenantId);
    next();
  } catch (error) {
    res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    return;
  }
};
