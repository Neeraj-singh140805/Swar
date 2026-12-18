import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/database';
import { UserRole } from '../../../shared/types';
import { EnvironmentConfig } from '../config/env';
import { getAdminSessionSecret } from './adminAuth.middleware';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: UserRole;
    username: string;
    fullName: string;
  };
}

// Generates JWT token for authenticated sessions
export function generateToken(user: { id: string; email: string; role: UserRole; username: string; fullName: string }): string {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, username: user.username, fullName: user.fullName },
    EnvironmentConfig.getJwtSecret(),
    { expiresIn: '7d' }
  );
}

// Strict authentication middleware: requires a valid JWT Bearer token or Admin Session cookie
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  // First, check dedicated admin session cookie or header
  const adminCookie = req.cookies?.swar_admin_session || req.headers['x-admin-token'];
  if (adminCookie) {
    try {
      const decoded = jwt.verify(adminCookie as string, getAdminSessionSecret()) as any;
      if (decoded.isAdmin && decoded.role === 'OWNER') {
        req.user = {
          id: 'admin-owner',
          email: 'owner@swar.music',
          role: 'OWNER',
          username: decoded.adminName || 'admin',
          fullName: 'Platform Owner'
        };
        next();
        return;
      }
    } catch {
      // Admin token invalid, proceed to check standard bearer token
    }
  }

  // Next, check standard user bearer token
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, EnvironmentConfig.getJwtSecret()) as any;
      req.user = decoded;
      next();
      return;
    } catch (err) {
      // Invalid token
    }
  }

  res.status(401).json({ success: false, message: 'Authentication required. Please sign in.' });
}

// Optional authentication middleware: if token is present, decode it; if not, proceed anonymously
export function optionalAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const adminCookie = req.cookies?.swar_admin_session || req.headers['x-admin-token'];
  if (adminCookie) {
    try {
      const decoded = jwt.verify(adminCookie as string, getAdminSessionSecret()) as any;
      if (decoded.isAdmin && decoded.role === 'OWNER') {
        req.user = {
          id: 'admin-owner',
          email: 'owner@swar.music',
          role: 'OWNER',
          username: decoded.adminName || 'admin',
          fullName: 'Platform Owner'
        };
        next();
        return;
      }
    } catch {}
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, EnvironmentConfig.getJwtSecret()) as any;
      req.user = decoded;
    } catch (err) {
      // Ignore invalid token and continue as guest
    }
  }
  next();
}

// Role-based authorization middleware
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    // If user has insufficient role, verify if they hold an active Admin Owner session
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      const adminCookie = req.cookies?.swar_admin_session || req.headers['x-admin-token'];
      if (adminCookie) {
        try {
          const decoded = jwt.verify(adminCookie as string, getAdminSessionSecret()) as any;
          if (decoded.isAdmin && decoded.role === 'OWNER') {
            req.user = {
              id: 'admin-owner',
              email: 'owner@swar.music',
              role: 'OWNER',
              username: decoded.adminName || 'admin',
              fullName: 'Platform Owner'
            };
            next();
            return;
          }
        } catch {}
      }

      if (!req.user) {
        res.status(401).json({ success: false, message: 'Authentication required' });
        return;
      }

      res.status(403).json({ success: false, message: 'Access denied. Insufficient permissions.' });
      return;
    }

    next();
  };
}
