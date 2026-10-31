import { Schema, model, Document, Types } from 'mongoose';

export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Won' | 'Lost';
export type LeadSource = 'Website' | 'Referral' | 'Google Ads' | 'LinkedIn' | 'Cold Outreach' | 'Other';

export interface ILead extends Document {
  tenantId: Types.ObjectId;
  name: string;
  company: string;
  email: string;
  phone?: string;
  source: LeadSource;
  status: LeadStatus;
  dealValue: number;
  assignedTo?: Types.ObjectId; // User ref
  nextFollowUp?: Date;
  notes?: string;
  lastActivityAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const leadSchema = new Schema<ILead>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required for data isolation'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Lead name is required'],
      trim: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    source: {
      type: String,
      enum: ['Website', 'Referral', 'Google Ads', 'LinkedIn', 'Cold Outreach', 'Other'],
      default: 'Website',
      required: true,
    },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Qualified', 'Won', 'Lost'],
      default: 'New',
      required: true,
    },
    dealValue: {
      type: Number,
      default: 0,
      min: [0, 'Deal value cannot be negative'],
    },
    assignedTo: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    nextFollowUp: {
      type: Date,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// High performance compound indexes scoped by tenant
leadSchema.index({ tenantId: 1, status: 1 });
leadSchema.index({ tenantId: 1, source: 1 });
leadSchema.index({ tenantId: 1, assignedTo: 1 });
leadSchema.index({ tenantId: 1, nextFollowUp: 1 });
leadSchema.index({ tenantId: 1, createdAt: -1 });
leadSchema.index({ tenantId: 1, name: 'text', company: 'text', email: 'text' });

export const Lead = model<ILead>('Lead', leadSchema);
