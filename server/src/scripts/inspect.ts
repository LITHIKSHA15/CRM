import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Tenant } from '../models/Tenant';
import { User } from '../models/User';
import { Lead } from '../models/Lead';
import { Activity } from '../models/Activity';

dotenv.config();

const inspect = async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/tatva_crm';
  console.log(`Connecting to: ${mongoUri}\n`);
  await mongoose.connect(mongoUri);

  const [tenants, users, leads, activities] = await Promise.all([
    Tenant.find().lean(),
    User.find().select('-password').lean(),
    Lead.find().populate('assignedTo', 'name email').lean(),
    Activity.find().sort({ createdAt: -1 }).limit(5).lean(),
  ]);

  console.log('====================================================');
  console.log(`🏢 TENANTS (${tenants.length})`);
  console.log('====================================================');
  console.table(tenants.map(t => ({ ID: t._id.toString(), Name: t.name, Slug: t.slug, Plan: t.plan })));

  console.log('\n====================================================');
  console.log(`👥 USERS (${users.length})`);
  console.log('====================================================');
  console.table(users.map(u => ({ ID: u._id.toString(), Name: u.name, Email: u.email, Role: u.role, TenantId: u.tenantId.toString() })));

  console.log('\n====================================================');
  console.log(`📊 LEADS (${leads.length})`);
  console.log('====================================================');
  console.table(leads.map(l => ({
    Lead: l.name,
    Company: l.company,
    Status: l.status,
    Source: l.source,
    Value: `$${l.dealValue}`,
    Owner: (l.assignedTo as any)?.name || 'Unassigned',
    TenantId: l.tenantId.toString()
  })));

  console.log('\n====================================================');
  console.log(`📝 RECENT ACTIVITIES (Last ${activities.length})`);
  console.log('====================================================');
  console.table(activities.map(a => ({
    Type: a.type,
    Title: a.title,
    LeadId: a.leadId.toString(),
    Date: new Date(a.createdAt).toLocaleString()
  })));

  await mongoose.disconnect();
};

inspect().catch(console.error);
