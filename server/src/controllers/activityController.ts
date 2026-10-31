import { Response } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { Activity } from '../models/Activity';
import { Lead } from '../models/Lead';
import { AuthenticatedRequest } from '../middleware/auth';

export const createActivitySchema = z.object({
  type: z.enum(['NOTE', 'CALL', 'EMAIL', 'MEETING', 'STATUS_CHANGE', 'ASSIGNMENT']).default('NOTE'),
  title: z.string().min(1, 'Title or summary is required').trim(),
  description: z.string().optional().default(''),
  nextFollowUp: z.string().optional().nullable(),
});

/**
 * Get chronological activity history for a specific lead.
 * Must belong to caller's tenant.
 */
export const getLeadActivities = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leadId } = req.params;

  if (!Types.ObjectId.isValid(leadId)) {
    res.status(400).json({ success: false, message: 'Invalid lead ID format' });
    return;
  }

  // Verify lead belongs to this tenant
  const lead = await Lead.findOne({ _id: leadId, tenantId: req.tenantId });
  if (!lead) {
    res.status(404).json({ success: false, message: 'Lead not found in this workspace' });
    return;
  }

  // Fetch activities in reverse chronological order
  const activities = await Activity.find({
    leadId: lead._id,
    tenantId: req.tenantId, // Multi-tenant scoping
  })
    .populate('performedBy', '_id name email avatar role')
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    data: activities,
  });
};

/**
 * Add a note or follow-up activity to a lead.
 */
export const createActivity = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  const { leadId } = req.params;
  const { type, title, description, nextFollowUp } = req.body;

  if (!Types.ObjectId.isValid(leadId)) {
    res.status(400).json({ success: false, message: 'Invalid lead ID format' });
    return;
  }

  // Multi-tenant check on the parent lead
  const lead = await Lead.findOne({ _id: leadId, tenantId: req.tenantId });
  if (!lead) {
    res.status(404).json({ success: false, message: 'Lead not found in this workspace' });
    return;
  }

  // If follow-up date was specified in the activity, update parent lead's nextFollowUp
  if (nextFollowUp) {
    lead.nextFollowUp = new Date(nextFollowUp);
  }
  lead.lastActivityAt = new Date();
  await lead.save();

  const activity = await Activity.create({
    tenantId: req.tenantId,
    leadId: lead._id,
    performedBy: req.user?.id,
    type,
    title,
    description: description || '',
  });

  const populatedActivity = await Activity.findById(activity._id).populate(
    'performedBy',
    '_id name email avatar role'
  );

  res.status(201).json({
    success: true,
    message: 'Activity recorded successfully',
    data: populatedActivity,
  });
};
