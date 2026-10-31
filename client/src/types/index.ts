export type LeadStatus = 'New' | 'Contacted' | 'Qualified' | 'Won' | 'Lost';
export type LeadSource = 'Website' | 'Referral' | 'Google Ads' | 'LinkedIn' | 'Cold Outreach' | 'Other';
export type ActivityType = 'NOTE' | 'STATUS_CHANGE' | 'ASSIGNMENT' | 'CALL' | 'EMAIL' | 'MEETING';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  role: 'ADMIN' | 'SALES_REP';
  avatar?: string;
}

export interface Tenant {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  plan?: string;
}

export interface Lead {
  _id: string;
  tenantId: string;
  name: string;
  company: string;
  email: string;
  phone?: string;
  source: LeadSource;
  status: LeadStatus;
  dealValue: number;
  assignedTo?: User;
  nextFollowUp?: string;
  notes?: string;
  lastActivityAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  _id: string;
  tenantId: string;
  leadId: string | Lead;
  performedBy: User;
  type: ActivityType;
  title: string;
  description: string;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface DashboardSummary {
  metrics: {
    totalLeads: number;
    activeLeads: number;
    wonLeads: number;
    conversionRate: string;
    totalPipelineValue: number;
    wonRevenue: number;
    followUps: {
      overdue: number;
      dueToday: number;
      totalPending: number;
    };
  };
  statusDistribution: Array<{
    status: LeadStatus;
    count: number;
    value: number;
  }>;
  sourceDistribution: Array<{
    source: LeadSource;
    count: number;
  }>;
  recentActivities: Activity[];
}

export interface DemoAccount {
  tenant: {
    id: string;
    name: string;
    slug: string;
  };
  users: Array<{
    id: string;
    name: string;
    email: string;
    role: 'ADMIN' | 'SALES_REP';
    passwordHint: string;
  }>;
}
