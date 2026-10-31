import { Response } from 'express';
import { User } from '../models/User';
import { AuthenticatedRequest } from '../middleware/auth';

/**
 * List all users within the caller's tenant workspace.
 * Used for populating lead ownership dropdowns and assignment filters.
 */
export const getTenantUsers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const users = await User.find({ tenantId: req.tenantId })
    .select('_id name email role avatar')
    .sort({ name: 1 });

  res.json({
    success: true,
    data: users,
  });
};
