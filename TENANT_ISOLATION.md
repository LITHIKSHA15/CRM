Multi-Tenant Data Isolation Architecture Note
=============================================

Project: TatvaCRM Lead Management Module  
Author: Candidate Submission  
Architecture Model: Shared Database, Shared Process, Discriminator-Based Tenant Scoping with Data-Access Guarding


1. Architectural Strategy
-------------------------

In multi-tenant SaaS systems, there are three primary data isolation patterns:

1. Separate Database per Tenant: Maximum physical isolation, highest operational and migration complexity.
2. Separate Schema per Tenant: Common in PostgreSQL; high connection overhead and complex migrations across schemas.
3. Shared Database, Shared Schema with Explicit Tenant Context (Discriminator Column): Selected for this architecture. Industry standard for modern high-density B2B SaaS (such as Salesforce, Slack, Notion) combined with strict backend/data-access query scoping and compound indexing.


2. Enforcement Across the Stack
-------------------------------

Tenant isolation is never delegated to frontend filtering. It is enforced across five defense-in-depth backend layers:

[ HTTP Request + Bearer JWT ]
             │
             ▼
┌──────────────────────────────────────────────┐
│ Layer 1: Authentication Middleware            │
│  - Verifies cryptographically signed JWT     │
│  - Extracts tenantId and userId              │
│  - Populates req.user & req.tenantId         │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│ Layer 2: Tenant Context Guard Middleware     │
│  - Strictly blocks requests without valid    │
│    tenant context (HTTP 403 Forbidden)       │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│ Layer 3: Controller & Service Query Scoping  │
│  - All queries mandate { tenantId } scoping  │
│  - findOne({ _id: leadId, tenantId })        │
│  - Prevents ID enumeration / cross-tenant ID │
│    tampering (returns HTTP 404 Not Found)    │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│ Layer 4: Cross-Tenant Relational Validation  │
│  - Validates foreign entity ownership:       │
│    Assignee User must belong to same tenant  │
│  - Parent Lead must belong to caller tenant  │
│    when logging activities or notes          │
└──────────────────────┬───────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────┐
│ Layer 5: Database Compound Indexing          │
│  - High performance, tenant-partitioned      │
│    compound indexes: { tenantId: 1, ... }    │
└──────────────────────────────────────────────┘


3. Concrete Implementation Details
----------------------------------

A. Token Context Extraction (server/src/middleware/auth.ts):

```typescript
export const authenticate = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, secret) as AuthUser;
  req.user = decoded;
  req.tenantId = new Types.ObjectId(decoded.tenantId);
  next();
};
```

B. Mandatory Scoping on Every Data Operation (server/src/controllers/leadController.ts):

- Reading a Single Lead:
```typescript
const lead = await Lead.findOne({
  _id: id,
  tenantId: req.tenantId, // Prevents cross-tenant leak even if an attacker guesses an ID
});
if (!lead) return res.status(404).json({ message: 'Lead not found in this workspace' });
```

- Listing Leads:
```typescript
const query = { tenantId: req.tenantId, ...filters };
const leads = await Lead.find(query).skip(skip).limit(limit);
```

- Updating Leads:
```typescript
const lead = await Lead.findOne({ _id: id, tenantId: req.tenantId });
// Audit log and updates saved only if tenant boundary is valid
```

C. Cross-Tenant Assignee Injection Protection:

A malicious user from Tenant B could attempt to assign their lead to a user from Tenant A (or vice versa).
The controller explicitly validates:
```typescript
if (payload.assignedTo) {
  const targetUser = await User.findOne({
    _id: payload.assignedTo,
    tenantId: req.tenantId, // Must belong to same tenant
  });
  if (!targetUser) {
    return res.status(400).json({
      message: 'Cannot assign lead: Selected user does not belong to your tenant workspace.'
    });
  }
}
```


4. Automated Proof and Validation
---------------------------------

Automated integration tests (server/tests/tenantIsolation.test.ts) run against an isolated test environment and assert:
1. Tenant 1 (Acme) can access their own lead (Passed)
2. SECURITY: Tenant 2 (Apex) CANNOT read Tenant 1 (Acme) lead (HTTP 404) (Passed)
3. SECURITY: Tenant 2 (Apex) CANNOT update Tenant 1 lead status (Passed)
4. SECURITY: Tenant 1 CANNOT assign lead to a user from Tenant 2 (Passed)
5. SECURITY: Tenant 2 CANNOT post notes or activities to Tenant 1 lead (Passed)
6. Tenant 2 lead listing does not include Tenant 1 leads (Passed)
7. Dashboard summary is strictly isolated per tenant (Passed)
