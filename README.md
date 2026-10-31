# TatvaCRM — Multi-Tenant SaaS Lead Management Engine

A robust, enterprise-grade **Lead Management & Pipeline Tracking Module** built for a 10-member consulting firm operating in a **Multi-Tenant SaaS architecture**.

---

## 📑 Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Tech Stack & Justifications](#tech-stack--justifications)
3. [Quick Start & Setup](#quick-start--setup)
4. [Sample Credentials & Demo Tenants](#sample-credentials--demo-tenants)
5. [Core Features](#core-features)
6. [Multi-Tenant Data Isolation](#multi-tenant-data-isolation)
7. [Automated Testing](#automated-testing)
8. [Candidate Walkthrough Q&A Guide](#candidate-walkthrough-qa-guide)

---

## 🏛️ Architecture Overview

The system is organized into clean, modular boundaries separating data access, business logic, validation, and presentation:

```
CRM/
├── server/
│   ├── src/
│   │   ├── config/          # MongoDB connection & environment config
│   │   ├── models/          # Mongoose Schemas (Tenant, User, Lead, Activity)
│   │   ├── middleware/      # Auth JWT, Tenant Context Guard, Zod Validator, Error Handler
│   │   ├── controllers/     # Lead, Activity, Dashboard, User, Auth controllers
│   │   ├── routes/          # Express REST API routes
│   │   ├── scripts/         # Automated database seeder (seed.ts)
│   │   ├── app.ts           # Express application configuration
│   │   └── index.ts         # Server entry point
│   └── tests/               # Automated integration tests for tenant isolation
├── client/
│   ├── src/
│   │   ├── components/      # LeadTable, LeadFilters, LeadModal, LeadDetailDrawer, DashboardStats, Navbar
│   │   ├── context/         # AuthContext & Multi-Tenant workspace state
│   │   ├── api/             # API client with token auto-attachment & error handling
│   │   ├── types/           # Complete TypeScript interfaces
│   │   └── App.tsx          # Main SaaS dashboard application
│   └── package.json
├── package.json             # Root orchestrator (concurrent dev runner)
├── TENANT_ISOLATION.md      # Detailed architectural note on SaaS isolation
└── README.md                # Comprehensive documentation
```

---

## 🚀 Quick Start & Setup

### Prerequisites
- **Node.js** (v18+ recommended)
- **MongoDB** running locally on default port `27017` (e.g., `mongodb://localhost:27017`)

### 1. Clone & Install Dependencies
Run from the root repository directory:
```bash
# Install dependencies across root, server, and client
npm run install:all
```

### 2. Seed Database
Populate 2 distinct sample tenants, 4 users, realistic leads, and chronological activity timelines:
```bash
npm run seed
```

### 3. Start Development Servers
Launch both the backend API (`localhost:5000`) and the Vite React frontend (`localhost:5173`):
```bash
npm run dev
```

### 4. Run Automated Tenant Isolation Tests
Run the automated test suite verifying cross-tenant isolation and data security:
```bash
npm test
```

---

## 🔑 Sample Credentials & Demo Tenants

The application includes an **interactive 1-click Demo Account Switcher** on the login page and top navbar for easy evaluation.

| Tenant Workspace | User | Email | Role | Default Password |
|---|---|---|---|---|
| **Acme Consulting Group** (`acme`) | Alice Johnson | `alice@acme.com` | ADMIN | `password123` |
| **Acme Consulting Group** (`acme`) | Bob Miller | `bob@acme.com` | SALES_REP | `password123` |
| **Apex Advisory Partners** (`apex`) | Carol White | `carol@apex.com` | ADMIN | `password123` |
| **Apex Advisory Partners** (`apex`) | Dan Richards | `dan@apex.com` | SALES_REP | `password123` |

---

## ✨ Core Features

1. **Lead Pipeline & Listing:**
   - Real-time search across Contact Name, Company, Email, and Phone.
   - 3 multi-dimensional filters: Status (`New`, `Contacted`, `Qualified`, `Won`, `Lost`), Source (`Website`, `Referral`, `Google Ads`, `LinkedIn`, etc.), and Assigned Owner.
   - Next Follow-up indicators with intelligent badges: **Overdue** (red alert), **Due Today** (amber alert), or future date.
   - Quick inline status switcher.

2. **Create & Edit Lead:**
   - Full field validation using Zod.
   - Fields: Full Name, Company, Work Email, Phone, Source, Status, Deal Value ($), Assigned Owner (restricted strictly to current tenant users), Follow-up Date, and Notes.

3. **Lead Detail & Audit Trail (Slide-over Drawer):**
   - Quick Status dropdown with automatic activity logging.
   - Quick Owner Reassignment with tenant validation.
   - Opportunity values, contact info, and follow-up scheduler.
   - **Chronological Activity Timeline**: Displays notes, phone call logs, meetings, status progressions, and assignment transfers with user attribution and timestamps.

4. **Activity Logger:**
   - Log Custom Notes, Discovery Calls, Proposal Meetings, and Emails.
   - Update the lead's next follow-up date simultaneously.

5. **Dashboard Analytics & Funnel:**
   - KPI Cards: Total Leads, Active Pipeline Value ($), Won Closed Revenue ($), Overdue / Today Follow-ups.
   - Visual multi-segment Status Funnel & distribution bar.
   - Source distribution chips.

---

## 🛡️ Multi-Tenant Data Isolation

Tenant isolation is enforced strictly on the backend/data-access layer:
- **No Shared State**: Authentication produces a JWT containing `tenantId`.
- **Backend Guard**: `requireTenant` middleware blocks any request without a tenant context.
- **Query Scoping**: Every query (`Lead.find`, `Lead.findOne`, `Activity.find`) is scoped with `{ tenantId: req.tenantId }`.
- **Foreign Entity Validation**: Assigning a lead to a user verifies that the user belongs to `req.tenantId`.
- **Cross-Tenant Attack Defense**: Even if an attacker knows the exact ObjectId of another tenant's lead, the query returns `404 Not Found`.

See [TENANT_ISOLATION.md](file:///c:/Users/lithi/OneDrive/Desktop/CRM/TENANT_ISOLATION.md) for full architectural documentation.

---

## 🎤 Candidate Walkthrough Q&A Guide

Prepared answers for the follow-up technical discussion:

### 1. Why did you structure the lead and activity data this way?
> *"In a sales CRM, lead data changes state constantly (status progressions, reassignments, notes). Normalizing activities into a separate `Activity` collection referencing `leadId` and `tenantId` ensures:
> 1) An immutable chronological audit trail without bloat or document size limits in MongoDB.
> 2) Fast timeline pagination and filtering by activity type.
> 3) High write throughput when logging follow-ups while keeping the `Lead` document compact for table listings and fast indexing."*

### 2. Where and how is tenant isolation enforced?
> *"Tenant isolation is enforced at the backend middleware and data-access layers, never on the frontend:
> 1) The authenticated JWT embeds the verified `tenantId`.
> 2) Middleware injects `req.tenantId` into every request.
> 3) All database queries mandate `{ tenantId: req.tenantId }`. Cross-tenant ID lookups return `404 Not Found`.
> 4) Cross-entity operations (e.g., assigning a user to a lead) explicitly query `User.findOne({ _id: userId, tenantId: req.tenantId })` to prevent cross-tenant ownership spoofing.
> 5) Database compound indexes `{ tenantId: 1, status: 1 }` enforce tenant partition boundaries at the storage engine level."*

### 3. How are authentication and authorization handled?
> *"Authentication uses stateless JSON Web Tokens (JWT) signed with HMAC-SHA256 and bcrypt-hashed passwords. Authorization is role-based (`ADMIN` vs `SALES_REP`) and tenant-scoped. Both user and tenant states are verified on every API request."*

### 4. What would you change if the system grew to millions of leads?
> *"1) **Database Partitioning / Sharding**: Shard MongoDB using `tenantId` as the shard key, ensuring queries for a single tenant hit a single shard.
> 2) **Pagination & Indexing**: Switch from skip/limit pagination to cursor-based keyset pagination using compound indexes `{ tenantId: 1, updatedAt: -1, _id: -1 }`.
> 3) **Caching**: Add Redis caching for tenant metadata, user lookups, and dashboard aggregations with cache invalidation on write events.
> 4) **Read/Write Splitting & Search**: Offload heavy text search and analytics to an Elasticsearch / OpenSearch cluster synced via MongoDB Change Streams."*

### 5. Which part of the solution would you improve with another day of development?
> *"1) Add bulk lead operations (bulk reassign, bulk status updates, CSV import/export).
> 2) Implement Webhooks / Server-Sent Events (SSE) for real-time collaboration when another rep updates a lead.
> 3) Add customizable custom fields per tenant using a dynamic schema or JSON key-value attributes.
> 4) Add automated email notification triggers when a follow-up becomes overdue."*

### 6. Which tools, libraries or AI assistants did you use, and how did you validate the generated work?
> *"I used modern Node.js/TypeScript with Express, Mongoose, Zod for validation, Jest/Supertest for automated integration testing, React with Vite and Tailwind CSS, and AI pair-programming assistants for scaffolding.
> I validated the work through:
> - Automated integration tests asserting tenant isolation, access rejection, and relational scoping.
> - Full end-to-end browser walkthrough testing lead creation, activity posting, and cross-workspace switching.
> - Verification of TypeScript build compilation with strict type checking."*
