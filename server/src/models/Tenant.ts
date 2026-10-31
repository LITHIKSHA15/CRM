import { Schema, model, Document } from 'mongoose';

export interface ITenant extends Document {
  name: string;
  slug: string;
  plan: 'TRIAL' | 'STARTER' | 'PROFESSIONAL' | 'ENTERPRISE';
  createdAt: Date;
  updatedAt: Date;
}

const tenantSchema = new Schema<ITenant>(
  {
    name: {
      type: String,
      required: [true, 'Tenant name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Tenant slug/identifier is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    plan: {
      type: String,
      enum: ['TRIAL', 'STARTER', 'PROFESSIONAL', 'ENTERPRISE'],
      default: 'PROFESSIONAL',
    },
  },
  {
    timestamps: true,
  }
);

export const Tenant = model<ITenant>('Tenant', tenantSchema);
