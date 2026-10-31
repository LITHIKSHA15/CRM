import { Schema, model, Document, Types } from 'mongoose';

export type ActivityType = 'NOTE' | 'STATUS_CHANGE' | 'ASSIGNMENT' | 'CALL' | 'EMAIL' | 'MEETING';

export interface IActivity extends Document {
  tenantId: Types.ObjectId;
  leadId: Types.ObjectId;
  performedBy: Types.ObjectId;
  type: ActivityType;
  title: string;
  description: string;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const activitySchema = new Schema<IActivity>(
  {
    tenantId: {
      type: Schema.Types.ObjectId,
      ref: 'Tenant',
      required: [true, 'Tenant ID is required for data isolation'],
      index: true,
    },
    leadId: {
      type: Schema.Types.ObjectId,
      ref: 'Lead',
      required: [true, 'Lead ID is required'],
      index: true,
    },
    performedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    type: {
      type: String,
      enum: ['NOTE', 'STATUS_CHANGE', 'ASSIGNMENT', 'CALL', 'EMAIL', 'MEETING'],
      default: 'NOTE',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Chronological feed query optimization scoped to tenant & lead
activitySchema.index({ tenantId: 1, leadId: 1, createdAt: -1 });

export const Activity = model<IActivity>('Activity', activitySchema);
