import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User';
import { Tenant } from '../models/Tenant';
import { AuthenticatedRequest } from '../middleware/auth';

export const loginSchema = z.object({
  email: z.string().email('Please provide a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const login = async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  // Find user and explicitly select password
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    res.status(401).json({ success: false, message: 'Invalid credentials. User not found.' });
    return;
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    res.status(401).json({ success: false, message: 'Invalid credentials. Password incorrect.' });
    return;
  }

  const tenant = await Tenant.findById(user.tenantId);
  if (!tenant) {
    res.status(403).json({ success: false, message: 'Tenant workspace not found or deactivated.' });
    return;
  }

  const secret = process.env.JWT_SECRET || 'supersecret_tatvacrm_jwt_key_2026_dev';
  const token = jwt.sign(
    {
      id: user._id.toString(),
      tenantId: user.tenantId.toString(),
      role: user.role,
      name: user.name,
      email: user.email,
    },
    secret,
    { expiresIn: '7d' }
  );

  res.json({
    success: true,
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    },
    tenant: {
      id: tenant._id,
      name: tenant.name,
      slug: tenant.slug,
      plan: tenant.plan,
    },
  });
};

export const getMe = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Not authenticated' });
    return;
  }

  const user = await User.findById(req.user.id);
  const tenant = await Tenant.findById(req.user.tenantId);

  if (!user || !tenant) {
    res.status(404).json({ success: false, message: 'User or Tenant workspace not found' });
    return;
  }

  res.json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    },
    tenant: {
      id: tenant._id,
      name: tenant.name,
      slug: tenant.slug,
      plan: tenant.plan,
    },
  });
};

/**
 * Returns pre-seeded demo accounts for one-click testing of multi-tenant isolation
 */
export const getDemoAccounts = async (_req: Request, res: Response): Promise<void> => {
  const tenants = await Tenant.find();
  const users = await User.find().populate('tenantId');

  const demoData = tenants.map((tenant) => {
    const tenantUsers = users.filter((u) => u.tenantId._id.toString() === tenant._id.toString());
    return {
      tenant: {
        id: tenant._id,
        name: tenant.name,
        slug: tenant.slug,
      },
      users: tenantUsers.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        passwordHint: 'password123',
      })),
    };
  });

  res.json({ success: true, data: demoData });
};
