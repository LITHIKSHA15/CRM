TatvaCRM - Multi-Tenant SaaS Lead Management Engine
===================================================

A standalone Lead Management and Pipeline Tracking module built for a 10-member consulting company operating in a multi-tenant SaaS architecture.


Table of Contents
-----------------
1. Architecture Overview
2. Tech Stack and Justifications
3. Quick Start and Setup
4. Sample Credentials and Demo Tenants
5. Core Features
6. Multi-Tenant Data Isolation
7. Automated Testing
8. Candidate Walkthrough Questions and Answers


Architecture Overview
---------------------
The system is organized into clean, modular boundaries separating data access, business logic, validation, and presentation:

```
CRM/
├── server/
│   ├── src/
│   │   ├── config/          MongoDB connection and environment config
│   │   ├── models/          Mongoose schemas (Tenant, User, Lead, Activity)
│   │   ├── middleware/      Auth JWT, Tenant context guard, Zod validator, Error handler
│   │   ├── controllers/     Lead, Activity, Dashboard, User, Auth controllers
│   │   ├── routes/          Express REST API routes
│   │   ├── scripts/         Database seed script (seed.ts) and inspect script (inspect.ts)
│   │   ├── app.ts           Express application setup
│   │   └── index.ts         Server entry point
│   └── tests/               Integration tests for tenant isolation
├── client/
│   ├── src/
│   │   ├── components/      LeadTable, LeadFilters, LeadModal, LeadDetailDrawer, DashboardStats, Navbar
│   │   ├── context/         AuthContext and multi-tenant workspace state
│   │   ├── api/             API client with JWT auto-attachment and error handling
│   │   ├── types/           TypeScript interfaces
│   │   └── App.tsx          Main application dashboard
│   └── package.json
├── package.json             Root orchestrator scripts
├── TENANT_ISOLATION.md      Detailed architectural note on SaaS isolation
└── README.md                Project documentation
```


Quick Start and Setup
---------------------

Prerequisites:
- Node.js (v18 or higher)
- MongoDB running locally (mongodb://localhost:27017) or a MongoDB Atlas cloud connection URI

1. Clone and Install Dependencies:
Run from the root directory:
```bash
npm run install:all
```

2. Seed Database:
Populates 2 sample tenants, 4 users, realistic leads, and chronological activity timelines:
```bash
npm run seed
```

3. Start Development Servers:
Launches both the backend API (localhost:5000) and the Vite frontend (localhost:5173):
```bash
npm run dev
```

4. Run Automated Tenant Isolation Tests:
Executes the integration test suite verifying cross-tenant isolation and security:
```bash
npm test
```


Sample Credentials and Demo Tenants
-----------------------------------

The login page contains one-click demo buttons to switch between workspaces and roles quickly during evaluation.

Tenant Workspace: Acme Consulting Group (slug: acme)
- Alice Johnson (Admin): alice@acme.com / password123
- Bob Miller (Sales Rep): bob@acme.com / password123

Tenant Workspace: Apex Advisory Partners (slug: apex)
- Carol White (Admin): carol@apex.com / password123
- Dan Richards (Sales Rep): dan@apex.com / password123


Core Features
-------------

1. Lead Pipeline and Directory:
- Search across contact name, company, email, and phone.
- Filters by status (New, Contacted, Qualified, Won, Lost), source (Website, Referral, Google Ads, LinkedIn, etc.), and assigned owner.
- Dynamic follow-up status indicators: Overdue (red alert), Due Today (amber alert), or Closed (Won/Lost).
- Inline status dropdown for quick transitions.

2. Create and Edit Lead:
- Field validation enforced with Zod schemas.
- Fields include name, company, email, phone, source, status, deal value, assigned owner (scoped strictly to current tenant team members), follow-up date, and notes.
- Automatic disabling of next follow-up dates when a deal is Won or Lost.

3. Lead Detail and Audit Trail (Slide-Over Drawer):
- Quick status and owner reassignment selectors.
- Chronological activity timeline displaying notes, discovery call logs, meetings, emails, and automatic status change audits.
- In-drawer activity logger to post updates and schedule follow-ups.

4. Dashboard Analytics and Funnel:
- Key metrics: total leads, pipeline value, won revenue, conversion rate, and pending follow-ups.
- Visual multi-segment status distribution bar and source breakdown badges.

5. Workspace Activity Stream:
- Standalone feed displaying recent team activities across leads in the current workspace.


Multi-Tenant Data Isolation
---------------------------

Tenant isolation is strictly enforced at the backend and data-access layer:
- No shared state: Authentication produces a signed JWT embedding tenantId.
- Guard middleware: All protected endpoints require a verified tenant context.
- Query scoping: Every database operation enforces tenantId scoping (such as Lead.find({ tenantId: req.tenantId })).
- Foreign entity validation: Assigning a lead verifies that the target user belongs to the caller tenant.
- Cross-tenant defense: Direct lookups with IDs belonging to another tenant return 404 Not Found.

See TENANT_ISOLATION.md for in-depth architecture details.


Candidate Walkthrough Questions and Answers
-------------------------------------------

1. Why did you structure the lead and activity data this way?
In a sales CRM, lead data changes state constantly (status progressions, reassignments, notes). Normalizing activities into a separate Activity collection referencing leadId and tenantId ensures:
- An immutable chronological audit trail without bloat or document size limits in MongoDB.
- Fast timeline pagination and filtering by activity type.
- High write throughput when logging follow-ups while keeping the Lead document compact for table listings and fast indexing.

2. Where and how is tenant isolation enforced?
Tenant isolation is enforced at the backend middleware and data-access layers, never on the frontend:
- The authenticated JWT embeds the verified tenantId.
- Middleware injects req.tenantId into every request.
- All database queries mandate { tenantId: req.tenantId }. Cross-tenant ID lookups return 404 Not Found.
- Cross-entity operations (such as assigning a user to a lead) explicitly query User.findOne({ _id: userId, tenantId: req.tenantId }) to prevent cross-tenant ownership spoofing.
- Database compound indexes { tenantId: 1, status: 1 } enforce tenant partition boundaries at the storage engine level.

3. How are authentication and authorization handled?
Authentication uses stateless JSON Web Tokens (JWT) signed with HMAC-SHA256 and bcrypt-hashed passwords. Authorization is role-based (ADMIN vs SALES_REP) and tenant-scoped. Both user and tenant states are verified on every API request.

4. What would you change if the system grew to millions of leads?
- Database Partitioning / Sharding: Shard MongoDB using tenantId as the shard key, ensuring queries for a single tenant hit a single shard.
- Pagination and Indexing: Switch from skip/limit pagination to cursor-based keyset pagination using compound indexes { tenantId: 1, updatedAt: -1, _id: -1 }.
- Caching: Add Redis caching for tenant metadata, user lookups, and dashboard aggregations with cache invalidation on write events.
- Read/Write Splitting and Search: Offload text search and analytics to an Elasticsearch or OpenSearch cluster synced via MongoDB Change Streams.

5. Which part of the solution would you improve with another day of development?
- Add bulk lead operations (bulk reassign, bulk status updates, CSV import and export).
- Implement Webhooks or Server-Sent Events (SSE) for real-time collaboration when another rep updates a lead.
- Add customizable custom fields per tenant using a dynamic schema or key-value attributes.
- Add automated email notification triggers when a follow-up becomes overdue.

6. Which tools, libraries or AI assistants did you use, and how did you validate the generated work?
I used Node.js/TypeScript with Express, Mongoose, Zod for validation, Jest and Supertest for automated integration testing, React with Vite and Tailwind CSS, and AI coding assistants for initial boilerplate scaffolding.
I validated the work through:
- Automated integration tests asserting tenant isolation, access rejection, and relational scoping.
- Full end-to-end browser testing of lead creation, activity posting, and cross-workspace isolation.
- Verification of TypeScript build compilation with strict type checking.
