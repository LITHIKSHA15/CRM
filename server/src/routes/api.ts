import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { requireTenant } from '../middleware/tenant';
import { validateRequest } from '../middleware/validate';
import {
  login,
  loginSchema,
  getMe,
  getDemoAccounts,
} from '../controllers/authController';
import {
  getLeads,
  getLeadById,
  createLead,
  createLeadSchema,
  updateLead,
  updateLeadSchema,
  updateLeadStatus,
  updateStatusSchema,
  deleteLead,
} from '../controllers/leadController';
import {
  getLeadActivities,
  createActivity,
  createActivitySchema,
} from '../controllers/activityController';
import { getDashboardSummary } from '../controllers/dashboardController';
import { getTenantUsers } from '../controllers/userController';

const router = Router();

// ========================
// Authentication Routes
// ========================
router.post('/auth/login', validateRequest(loginSchema), login);
router.get('/auth/me', authenticate, getMe);
router.get('/auth/demo-accounts', getDemoAccounts);

// ========================
// Protected SaaS Routes (Requires Auth & Tenant Context)
// ========================
router.use(authenticate);
router.use(requireTenant);

// User / Team Management
router.get('/users', getTenantUsers);

// Dashboard Summary & Analytics
router.get('/dashboard/summary', getDashboardSummary);

// Leads Management
router.get('/leads', getLeads);
router.post('/leads', validateRequest(createLeadSchema), createLead);
router.get('/leads/:id', getLeadById);
router.put('/leads/:id', validateRequest(updateLeadSchema), updateLead);
router.patch('/leads/:id/status', validateRequest(updateStatusSchema), updateLeadStatus);
router.delete('/leads/:id', deleteLead);

// Chronological Activities & Notes
router.get('/leads/:leadId/activities', getLeadActivities);
router.post('/leads/:leadId/activities', validateRequest(createActivitySchema), createActivity);

export default router;
