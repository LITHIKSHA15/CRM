import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app';
import { Tenant } from '../src/models/Tenant';
import { User } from '../src/models/User';
import { Lead } from '../src/models/Lead';
import { Activity } from '../src/models/Activity';

describe('Multi-Tenant Data Isolation & API Security Tests', () => {
  let acmeToken: string;
  let apexToken: string;
  let acmeLeadId: string;
  let apexUserId: string;

  beforeAll(async () => {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/tatva_crm_test';
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(mongoUri);
    }

    // Clean test database
    await Promise.all([
      Tenant.deleteMany({}),
      User.deleteMany({}),
      Lead.deleteMany({}),
      Activity.deleteMany({}),
    ]);

    // Create 2 distinct tenants
    const tenantAcme = await Tenant.create({ name: 'Acme Test Corp', slug: 'acme-test' });
    const tenantApex = await Tenant.create({ name: 'Apex Test Advisory', slug: 'apex-test' });

    // Create user in Acme
    await User.create({
      tenantId: tenantAcme._id,
      name: 'Alice Acme',
      email: 'alice@acmetest.com',
      password: 'password123',
      role: 'ADMIN',
    });

    // Create user in Apex
    const apexUser = await User.create({
      tenantId: tenantApex._id,
      name: 'Carol Apex',
      email: 'carol@apextest.com',
      password: 'password123',
      role: 'ADMIN',
    });
    apexUserId = apexUser._id.toString();

    // Authenticate Acme user
    const acmeLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@acmetest.com', password: 'password123' });
    acmeToken = acmeLoginRes.body.token;

    // Authenticate Apex user
    const apexLoginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'carol@apextest.com', password: 'password123' });
    apexToken = apexLoginRes.body.token;

    // Create a Lead belonging to Acme
    const createLeadRes = await request(app)
      .post('/api/leads')
      .set('Authorization', `Bearer ${acmeToken}`)
      .send({
        name: 'Secret Acme Lead',
        company: 'Confidential Corp',
        email: 'ceo@confidential.com',
        source: 'Website',
        status: 'New',
        dealValue: 50000,
      });
    acmeLeadId = createLeadRes.body.data._id;
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  test('Tenant 1 (Acme) can access their own lead', async () => {
    const res = await request(app)
      .get(`/api/leads/${acmeLeadId}`)
      .set('Authorization', `Bearer ${acmeToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe('Secret Acme Lead');
  });

  test('SECURITY: Tenant 2 (Apex) CANNOT read Tenant 1 (Acme) lead (Data Isolation)', async () => {
    const res = await request(app)
      .get(`/api/leads/${acmeLeadId}`)
      .set('Authorization', `Bearer ${apexToken}`);

    // Must return 404 Not Found to prevent data exposure or ID enumeration
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  test('SECURITY: Tenant 2 (Apex) CANNOT update Tenant 1 (Acme) lead status', async () => {
    const res = await request(app)
      .put(`/api/leads/${acmeLeadId}`)
      .set('Authorization', `Bearer ${apexToken}`)
      .send({ status: 'Won' });

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);

    // Verify lead was not modified in Acme
    const verifyRes = await request(app)
      .get(`/api/leads/${acmeLeadId}`)
      .set('Authorization', `Bearer ${acmeToken}`);
    expect(verifyRes.body.data.status).toBe('New');
  });

  test('SECURITY: Tenant 1 (Acme) CANNOT assign their lead to a user from Tenant 2 (Apex)', async () => {
    const res = await request(app)
      .put(`/api/leads/${acmeLeadId}`)
      .set('Authorization', `Bearer ${acmeToken}`)
      .send({ assignedTo: apexUserId });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toMatch(/does not belong to your tenant workspace/i);
  });

  test('SECURITY: Tenant 2 (Apex) CANNOT post notes or activities to Tenant 1 lead', async () => {
    const res = await request(app)
      .post(`/api/leads/${acmeLeadId}/activities`)
      .set('Authorization', `Bearer ${apexToken}`)
      .send({
        type: 'NOTE',
        title: 'Malicious Injected Note',
        description: 'Trying to tamper with competitor data',
      });

    expect(res.status).toBe(404);
  });

  test('Tenant 2 lead listing does not include Tenant 1 leads', async () => {
    const res = await request(app)
      .get('/api/leads')
      .set('Authorization', `Bearer ${apexToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBe(0); // Apex has no leads yet
  });

  test('Dashboard summary is strictly isolated per tenant', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${apexToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.metrics.totalLeads).toBe(0);
    expect(res.body.data.metrics.totalPipelineValue).toBe(0);
  });
});
