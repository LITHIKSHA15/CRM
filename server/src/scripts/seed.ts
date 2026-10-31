import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Tenant } from '../models/Tenant';
import { User } from '../models/User';
import { Lead } from '../models/Lead';
import { Activity } from '../models/Activity';

dotenv.config();

const seedDatabase = async () => {
  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/tatva_crm';

  console.log(`[Seed] Connecting to MongoDB: ${mongoUri}...`);
  await mongoose.connect(mongoUri);

  console.log('[Seed] Clearing existing collections...');
  await Promise.all([
    Tenant.deleteMany({}),
    User.deleteMany({}),
    Lead.deleteMany({}),
    Activity.deleteMany({}),
  ]);

  console.log('[Seed] Creating Tenants...');
  const tenantAcme = await Tenant.create({
    name: 'Acme Consulting Group',
    slug: 'acme',
    plan: 'ENTERPRISE',
  });

  const tenantApex = await Tenant.create({
    name: 'Apex Advisory Partners',
    slug: 'apex',
    plan: 'PROFESSIONAL',
  });

  console.log('[Seed] Creating Users...');
  // Acme users
  const alice = await User.create({
    tenantId: tenantAcme._id,
    name: 'Alice Johnson',
    email: 'alice@acme.com',
    password: 'password123',
    role: 'ADMIN',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
  });

  const bob = await User.create({
    tenantId: tenantAcme._id,
    name: 'Bob Miller',
    email: 'bob@acme.com',
    password: 'password123',
    role: 'SALES_REP',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
  });

  // Apex users
  const carol = await User.create({
    tenantId: tenantApex._id,
    name: 'Carol White',
    email: 'carol@apex.com',
    password: 'password123',
    role: 'ADMIN',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
  });

  const dan = await User.create({
    tenantId: tenantApex._id,
    name: 'Dan Richards',
    email: 'dan@apex.com',
    password: 'password123',
    role: 'SALES_REP',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150',
  });

  console.log('[Seed] Creating Leads and Activity Histories for Acme Consulting...');
  const now = new Date();
  const pastDays = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const futureDays = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  // Acme Lead 1: Qualified enterprise client
  const acmeLead1 = await Lead.create({
    tenantId: tenantAcme._id,
    name: 'David Vance',
    company: 'Skyline Logistics Inc.',
    email: 'dvance@skylinelogistics.com',
    phone: '+1 (555) 234-5678',
    source: 'Website',
    status: 'Qualified',
    dealValue: 48000,
    assignedTo: bob._id,
    nextFollowUp: futureDays(2),
    notes: 'Inquired about supply-chain software integration and process consulting.',
    lastActivityAt: pastDays(1),
  });

  await Activity.create([
    {
      tenantId: tenantAcme._id,
      leadId: acmeLead1._id,
      performedBy: alice._id,
      type: 'NOTE',
      title: 'Inbound Enquiry Received',
      description: 'Submitted demo request form from website pricing page.',
      createdAt: pastDays(6),
    },
    {
      tenantId: tenantAcme._id,
      leadId: acmeLead1._id,
      performedBy: alice._id,
      type: 'ASSIGNMENT',
      title: 'Assigned to Bob Miller',
      description: 'Allocated to senior rep based on enterprise lead tier.',
      createdAt: pastDays(5),
    },
    {
      tenantId: tenantAcme._id,
      leadId: acmeLead1._id,
      performedBy: bob._id,
      type: 'CALL',
      title: 'Discovery Call Completed',
      description: 'Discussed requirements. Client has 150 drivers and needs automated dispatch routing.',
      createdAt: pastDays(3),
    },
    {
      tenantId: tenantAcme._id,
      leadId: acmeLead1._id,
      performedBy: bob._id,
      type: 'STATUS_CHANGE',
      title: 'Status updated to Qualified',
      description: 'Budget confirmed at $48k and decision timeline is Q4.',
      createdAt: pastDays(1),
    },
  ]);

  // Acme Lead 2: Won Deal
  const acmeLead2 = await Lead.create({
    tenantId: tenantAcme._id,
    name: 'Elena Rostova',
    company: 'Nexus Health Systems',
    email: 'elena.rostova@nexushealth.org',
    phone: '+1 (555) 789-0123',
    source: 'Referral',
    status: 'Won',
    dealValue: 75000,
    assignedTo: bob._id,
    nextFollowUp: undefined,
    notes: 'Referred by Dr. Patel. Multi-clinic patient billing workflow review.',
    lastActivityAt: pastDays(2),
  });

  await Activity.create([
    {
      tenantId: tenantAcme._id,
      leadId: acmeLead2._id,
      performedBy: bob._id,
      type: 'MEETING',
      title: 'Final Proposal Presentation',
      description: 'Executive committee approved contract with annual SLA.',
      createdAt: pastDays(4),
    },
    {
      tenantId: tenantAcme._id,
      leadId: acmeLead2._id,
      performedBy: bob._id,
      type: 'STATUS_CHANGE',
      title: 'Status updated to Won',
      description: 'Contract signed. Onboarding scheduled for next Monday.',
      createdAt: pastDays(2),
    },
  ]);

  // Acme Lead 3: Contacted (Follow-up due Today)
  const acmeLead3 = await Lead.create({
    tenantId: tenantAcme._id,
    name: 'Marcus Brody',
    company: 'Brody FinTech Capital',
    email: 'mbrody@brodycap.com',
    phone: '+1 (555) 345-9876',
    source: 'Google Ads',
    status: 'Contacted',
    dealValue: 32000,
    assignedTo: alice._id,
    nextFollowUp: now, // Due Today!
    notes: 'Clicked on Google Ad campaign for fintech regulatory advisory.',
    lastActivityAt: pastDays(2),
  });

  await Activity.create({
    tenantId: tenantAcme._id,
    leadId: acmeLead3._id,
    performedBy: alice._id,
    type: 'CALL',
    title: 'Intro Call',
    description: 'Left voicemail and sent introductory deck via email.',
    createdAt: pastDays(2),
  });

  // Acme Lead 4: New Inbound (Unassigned)
  const acmeLead4 = await Lead.create({
    tenantId: tenantAcme._id,
    name: 'Sophia Patel',
    company: 'Solaris Energy Labs',
    email: 'spatel@solarisenergy.io',
    phone: '+1 (555) 456-1122',
    source: 'Website',
    status: 'New',
    dealValue: 22000,
    assignedTo: undefined,
    nextFollowUp: futureDays(1),
    notes: 'Contacted via contact us form requesting consulting rate card.',
    lastActivityAt: now,
  });

  await Activity.create({
    tenantId: tenantAcme._id,
    leadId: acmeLead4._id,
    performedBy: alice._id,
    type: 'NOTE',
    title: 'New Lead Created',
    description: 'Submitted online contact form.',
    createdAt: now,
  });

  // Acme Lead 5: Overdue Follow-up
  const acmeLead5 = await Lead.create({
    tenantId: tenantAcme._id,
    name: 'Thomas Wright',
    company: 'Wright & Sons Architecture',
    email: 'twright@wrightarch.com',
    phone: '+1 (555) 888-9900',
    source: 'Referral',
    status: 'Contacted',
    dealValue: 18500,
    assignedTo: bob._id,
    nextFollowUp: pastDays(2), // Overdue!
    notes: 'Needs ERP migration assistance.',
    lastActivityAt: pastDays(4),
  });

  await Activity.create({
    tenantId: tenantAcme._id,
    leadId: acmeLead5._id,
    performedBy: bob._id,
    type: 'EMAIL',
    title: 'Follow-up Email Sent',
    description: 'Requested availability for discovery call.',
    createdAt: pastDays(4),
  });

  // Acme Lead 6: Lost
  const acmeLead6 = await Lead.create({
    tenantId: tenantAcme._id,
    name: 'Rachel Green',
    company: 'Bloom Retailers',
    email: 'rgreen@bloomretail.com',
    phone: '+1 (555) 777-3344',
    source: 'Google Ads',
    status: 'Lost',
    dealValue: 12000,
    assignedTo: bob._id,
    notes: 'Project put on hold due to budget freeze.',
    lastActivityAt: pastDays(8),
  });

  await Activity.create({
    tenantId: tenantAcme._id,
    leadId: acmeLead6._id,
    performedBy: bob._id,
    type: 'STATUS_CHANGE',
    title: 'Status updated to Lost',
    description: 'Client deferred decision to next fiscal year.',
    createdAt: pastDays(8),
  });

  console.log('[Seed] Creating Leads and Activity Histories for Apex Advisory Partners (Tenant 2)...');
  // Apex Lead 1
  const apexLead1 = await Lead.create({
    tenantId: tenantApex._id,
    name: 'Victor Sterling',
    company: 'Sterling Global Asset Management',
    email: 'v.sterling@sterlingasset.com',
    phone: '+1 (555) 912-3456',
    source: 'Referral',
    status: 'Qualified',
    dealValue: 65000,
    assignedTo: dan._id,
    nextFollowUp: futureDays(3),
    notes: 'Referred by board member. Looking for hedge fund compliance audit.',
    lastActivityAt: pastDays(1),
  });

  await Activity.create([
    {
      tenantId: tenantApex._id,
      leadId: apexLead1._id,
      performedBy: carol._id,
      type: 'NOTE',
      title: 'Referral Note',
      description: 'High net-worth client introduced by partner.',
      createdAt: pastDays(5),
    },
    {
      tenantId: tenantApex._id,
      leadId: apexLead1._id,
      performedBy: dan._id,
      type: 'CALL',
      title: 'Introductory Consultation',
      description: 'Discussed SEC regulatory scope and milestones.',
      createdAt: pastDays(2),
    },
  ]);

  // Apex Lead 2
  const apexLead2 = await Lead.create({
    tenantId: tenantApex._id,
    name: 'Isabella Fontaine',
    company: 'Fontaine Hospitality Brands',
    email: 'isabella@fontainegroup.fr',
    phone: '+33 1 42 68 55 00',
    source: 'Website',
    status: 'Won',
    dealValue: 92000,
    assignedTo: carol._id,
    nextFollowUp: undefined,
    notes: 'Luxury boutique hotel chain management overhaul.',
    lastActivityAt: pastDays(3),
  });

  await Activity.create({
    tenantId: tenantApex._id,
    leadId: apexLead2._id,
    performedBy: carol._id,
    type: 'STATUS_CHANGE',
    title: 'Status updated to Won',
    description: 'Retainer contract executed for 12 months.',
    createdAt: pastDays(3),
  });

  // Apex Lead 3
  const apexLead3 = await Lead.create({
    tenantId: tenantApex._id,
    name: 'Liam Vance',
    company: 'Vance BioPharma Ltd',
    email: 'lvance@vancebiopharma.co.uk',
    phone: '+44 20 7946 0912',
    source: 'Google Ads',
    status: 'New',
    dealValue: 40000,
    assignedTo: dan._id,
    nextFollowUp: now,
    notes: 'Clinical trial risk management advisory.',
    lastActivityAt: now,
  });

  await Activity.create({
    tenantId: tenantApex._id,
    leadId: apexLead3._id,
    performedBy: dan._id,
    type: 'NOTE',
    title: 'Lead Created',
    description: 'Inbound web query from UK division.',
    createdAt: now,
  });

  console.log('\n==========================================================');
  console.log('✅ DATABASE SEEDING COMPLETED SUCCESSFULLY!');
  console.log('==========================================================');
  console.log('Sample Tenants & Users Created:');
  console.log('----------------------------------------------------------');
  console.log('🏢 TENANT 1: Acme Consulting Group (slug: "acme")');
  console.log('   👤 Alice Johnson (Admin): alice@acme.com / password123');
  console.log('   👤 Bob Miller (Sales Rep): bob@acme.com / password123');
  console.log('   📊 Leads count: 6');
  console.log('----------------------------------------------------------');
  console.log('🏢 TENANT 2: Apex Advisory Partners (slug: "apex")');
  console.log('   👤 Carol White (Admin): carol@apex.com / password123');
  console.log('   👤 Dan Richards (Sales Rep): dan@apex.com / password123');
  console.log('   📊 Leads count: 3');
  console.log('==========================================================\n');

  await mongoose.disconnect();
};

seedDatabase().catch((err) => {
  console.error('[Seed Error]:', err);
  process.exit(1);
});
