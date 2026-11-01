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



