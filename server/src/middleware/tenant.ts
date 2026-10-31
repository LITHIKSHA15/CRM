import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';

/**
 * Tenant Isolation Guard Middleware:
 * Guarantees that req.tenantId is validly populated from the authenticated session.
 * Protects every multi-tenant route from cross-tenant data leaks.
 */
export const requireTenant = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (!req.tenantId || !req.user?.tenantId) {
    res.status(403).json({
      success: false,
      message: 'Access denied: Valid tenant context is required.',
    });
    return;
  }
  next();
};

/**
 * Scoping utility to ensure every MongoDB filter query strictly adheres
 * to the authenticated tenant.
 */
export const withTenantFilter = <T extends Record<string, any>>(req: AuthenticatedRequest, filter: T = {} as T): T & { tenantId: any } => {
  if (!req.tenantId) {
    throw new Error('Attempted to execute tenant-scoped query without active tenantId.');
  }
  return {
    ...filter,
    tenantId: req.tenantId,
  };
};
