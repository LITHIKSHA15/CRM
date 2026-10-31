import { Response } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { Lead, LeadStatus, LeadSource } from '../models/Lead';
import { User } from '../models/User';
import { Activity } from '../models/Activity';
import { AuthenticatedRequest } from '../middleware/auth';

// Validation schemas
export const createLeadSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').trim(),
  company: z.string().min(1, 'Company is required').trim(),
  email: z.string().email('Valid email is required').trim(),
  phone: z.string().optional().default(''),
  source: z.enum(['Website', 'Referral', 'Google Ads', 'LinkedIn', 'Cold Outreach', 'Other']).default('Website'),
  status: z.enum(['New', 'Contacted', 'Qualified', 'Won', 'Lost']).default('New'),
  dealValue: z.number().min(0, 'Deal value cannot be negative').optional().default(0),
  assignedTo: z.string().optional().nullable(),
  nextFollowUp: z.string().optional().nullable(),
  notes: z.string().optional().default(''),
});

export const updateLeadSchema = createLeadSchema.partial();

export const assignLeadSchema = z.object({
  assignedTo: z.string().nullable(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['New', 'Contacted', 'Qualified', 'Won', 'Lost']),
  note: z.string().optional(),
});

/**
 * List Leads with pagination, search, and filters.
 * Strictly scoped to the authenticated tenant.
 */
export const getLeads = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { search, status, source, assignedTo, sortBy = 'updatedAt', sortOrder = 'desc', page = '1', limit = '50' } = req.query;

  // Enforce Tenant Boundary
  const query: Record<string, any> = { tenantId: req.tenantId };

  // Status Filter
  if (status && status !== 'ALL') {
    query.status = status;
  }

  // Source Filter
  if (source && source !== 'ALL') {
    query.source = source;
  }

  // Assigned Owner Filter
  if (assignedTo && assignedTo !== 'ALL') {
    if (assignedTo === 'UNASSIGNED') {
      query.assignedTo = { $exists: false };
    } else if (Types.ObjectId.isValid(assignedTo as string)) {
      query.assignedTo = new Types.ObjectId(assignedTo as string);
    }
  }

  // Search Filter (Regex over name, company, email)
  if (search && typeof search === 'string' && search.trim() !== '') {
    const searchRegex = new RegExp(search.trim(), 'i');
    query.$or = [
      { name: searchRegex },
      { company: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
    ];
  }

  const sortDirection = sortOrder === 'asc' ? 1 : -1;
  const sortOptions: Record<string, any> = {};
  sortOptions[sortBy as string] = sortDirection;

  const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
  const limitNum = Math.max(1, Math.min(100, parseInt(limit as string, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const [leads, totalCount] = await Promise.all([
    Lead.find(query)
      .populate('assignedTo', '_id name email avatar role')
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum),
    Lead.countDocuments(query),
  ]);

  res.json({
    success: true,
    data: leads,
    pagination: {
      total: totalCount,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(totalCount / limitNum),
    },
  });
};

/**
 * Get single Lead detail by ID.
 * Multi-tenant guard: returns 404 if the lead does not belong to the tenant.
 */
export const getLeadById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid lead ID format' });
    return;
  }

  const lead = await Lead.findOne({
    _id: id,
    tenantId: req.tenantId, // Strict tenant boundary
  }).populate('assignedTo', '_id name email avatar role');

  if (!lead) {
    res.status(404).json({
      success: false,
      message: 'Lead not found or does not belong to your workspace.',
    });
    return;
  }

  res.json({ success: true, data: lead });
};

/**
 * Create a new Lead.
 * Binds lead strictly to the creator's tenant and logs initial activity.
 */
export const createLead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const payload = req.body;

  // If assignedTo is provided, ensure assigned user belongs to this tenant
  let assignedUser = null;
  if (payload.assignedTo && Types.ObjectId.isValid(payload.assignedTo)) {
    assignedUser = await User.findOne({
      _id: payload.assignedTo,
      tenantId: req.tenantId,
    });
    if (!assignedUser) {
      res.status(400).json({
        success: false,
        message: 'Cannot assign lead: Selected user does not belong to your tenant workspace.',
      });
      return;
    }
  }

  const newLead = new Lead({
    ...payload,
    tenantId: req.tenantId, // Bound to authenticated tenant
    assignedTo: assignedUser ? assignedUser._id : undefined,
    nextFollowUp: payload.nextFollowUp ? new Date(payload.nextFollowUp) : undefined,
    lastActivityAt: new Date(),
  });

  await newLead.save();

  // Create initial activity log
  await Activity.create({
    tenantId: req.tenantId,
    leadId: newLead._id,
    performedBy: req.user?.id,
    type: 'NOTE',
    title: 'Lead Created',
    description: payload.notes || `Lead created from source: ${payload.source}`,
  });

  const populatedLead = await Lead.findById(newLead._id).populate('assignedTo', '_id name email avatar');

  res.status(201).json({
    success: true,
    message: 'Lead created successfully',
    data: populatedLead,
  });
};

/**
 * Update an existing Lead.
 * Automatically audits changes (status, owner, etc.) into Activity timeline.
 */
export const updateLead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const updates = req.body;

  if (!Types.ObjectId.isValid(id)) {
    res.status(400).json({ success: false, message: 'Invalid lead ID format' });
    return;
  }

  // Fetch current lead within tenant boundary
  const lead = await Lead.findOne({ _id: id, tenantId: req.tenantId });
  if (!lead) {
    res.status(404).json({
      success: false,
      message: 'Lead not found or does not belong to your workspace.',
    });
    return;
  }

  const activitiesToCreate = [];

  // 1. Audit Status Change
  if (updates.status && updates.status !== lead.status) {
    activitiesToCreate.push({
      tenantId: req.tenantId,
      leadId: lead._id,
      performedBy: req.user?.id,
      type: 'STATUS_CHANGE',
      title: `Status updated to ${updates.status}`,
      description: `Lead status progressed from "${lead.status}" to "${updates.status}".`,
      metadata: { oldStatus: lead.status, newStatus: updates.status },
    });
    lead.status = updates.status as LeadStatus;
    if (['Won', 'Lost'].includes(lead.status)) {
      lead.nextFollowUp = undefined;
    }
  }

  // 2. Audit Assignment Change
  if (updates.assignedTo !== undefined) {
    const newOwnerId = updates.assignedTo ? updates.assignedTo.toString() : null;
    const currentOwnerId = lead.assignedTo ? lead.assignedTo.toString() : null;

    if (newOwnerId !== currentOwnerId) {
      let targetUser = null;
      if (newOwnerId) {
        targetUser = await User.findOne({ _id: newOwnerId, tenantId: req.tenantId });
        if (!targetUser) {
          res.status(400).json({
            success: false,
            message: 'Target assignee does not belong to your tenant workspace.',
          });
          return;
        }
      }

      lead.assignedTo = targetUser ? (targetUser._id as any) : undefined;
      activitiesToCreate.push({
        tenantId: req.tenantId,
        leadId: lead._id,
        performedBy: req.user?.id,
        type: 'ASSIGNMENT',
        title: targetUser ? `Assigned to ${targetUser.name}` : 'Unassigned',
        description: targetUser
          ? `Lead ownership transferred to ${targetUser.name}.`
          : 'Lead ownership removed.',
        metadata: { oldOwner: currentOwnerId, newOwner: newOwnerId },
      });
    }
  }

  // Update remaining fields
  if (updates.name !== undefined) lead.name = updates.name;
  if (updates.company !== undefined) lead.company = updates.company;
  if (updates.email !== undefined) lead.email = updates.email;
  if (updates.phone !== undefined) lead.phone = updates.phone;
  if (updates.source !== undefined) lead.source = updates.source as LeadSource;
  if (updates.dealValue !== undefined) lead.dealValue = updates.dealValue;
  if (updates.notes !== undefined) lead.notes = updates.notes;
  if (updates.nextFollowUp !== undefined) {
    lead.nextFollowUp = updates.nextFollowUp ? new Date(updates.nextFollowUp) : undefined;
  }

  lead.lastActivityAt = new Date();
  await lead.save();

  // Save audit activities if any
  if (activitiesToCreate.length > 0) {
    await Activity.insertMany(activitiesToCreate);
  }

  const updatedLead = await Lead.findById(lead._id).populate('assignedTo', '_id name email avatar role');

  res.json({
    success: true,
    message: 'Lead updated successfully',
    data: updatedLead,
  });
};

/**
 * Quick status update helper.
 */
export const updateLeadStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { status, note } = req.body;

  const lead = await Lead.findOne({ _id: id, tenantId: req.tenantId });
  if (!lead) {
    res.status(404).json({ success: false, message: 'Lead not found in this workspace' });
    return;
  }

  const oldStatus = lead.status;
  lead.status = status;
  // Automatically clear follow-up for closed deals
  if (['Won', 'Lost'].includes(status)) {
    lead.nextFollowUp = undefined;
  }
  lead.lastActivityAt = new Date();
  await lead.save();

  await Activity.create({
    tenantId: req.tenantId,
    leadId: lead._id,
    performedBy: req.user?.id,
    type: 'STATUS_CHANGE',
    title: `Status changed to ${status}`,
    description: note || `Changed from ${oldStatus} to ${status}`,
    metadata: { oldStatus, newStatus: status },
  });

  const populatedLead = await Lead.findById(lead._id).populate('assignedTo', '_id name email avatar role');

  res.json({
    success: true,
    message: `Status updated to ${status}`,
    data: populatedLead,
  });
};

/**
 * Delete a lead within the caller's tenant boundary.
 */
export const deleteLead = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  const lead = await Lead.findOneAndDelete({ _id: id, tenantId: req.tenantId });
  if (!lead) {
    res.status(404).json({ success: false, message: 'Lead not found in this workspace' });
    return;
  }

  // Clean up activities associated with this lead
  await Activity.deleteMany({ leadId: id, tenantId: req.tenantId });

  res.json({ success: true, message: 'Lead deleted successfully' });
};
