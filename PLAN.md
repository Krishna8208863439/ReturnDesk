# ReturnDesk Implementation Plan

## Status: In Progress

## Assumptions

1. **PDF Not Available**: ReturnDesk_Assignment_2.pdf was not found in the project directory. Using standard e-commerce return reasons found in the existing schema: DEFECTIVE, WRONG_ITEM, NOT_AS_DESCRIBED, NO_LONGER_NEEDED, SIZE_ISSUE, DAMAGED_IN_SHIPPING, OTHER.

2. **Database**: Using PostgreSQL 16 running locally at localhost:5432 (confirmed running).

3. **Reference Format**: RD-YYYY-NNNN (e.g., RD-2026-0001) with ReferenceSequence table for concurrency-safe generation.

4. **Soft Deletion**: deletedAt timestamp approach, excluded from normal queries.

5. **Business Rules**:
   - Status transitions: OPEN → IN_REVIEW → APPROVED → COMPLETED, with IN_REVIEW → REJECTED
   - Edit allowed only in OPEN and IN_REVIEW
   - Remove allowed only for OPEN and REJECTED
   - Approval requires resolution
   - REFUND requires positive refundAmount
   - REPLACEMENT and STORE_CREDIT require null refundAmount

## Phases

### Phase 1: Project and Database ✓ PARTIAL (needs rework)
**Existing**: Basic Next.js setup, Prisma schema with enums
**Missing**:
- ReferenceSequence table
- Hand-written migration with CHECK constraints
- Partial unique index for duplicate prevention
- Note trigger for immutability
- Migration verification tests
- Vitest setup (currently using Jest)

**Files to modify**:
- `prisma/schema.prisma` - Add ReferenceSequence model, change onDelete to Restrict
- `prisma/migrations/` - Create hand-written migration with constraints
- Remove Jest, install Vitest
- Verify constraints with psql

**Commit**: "Database schema and migrations"

### Phase 2: Business Logic
**Missing**: Everything needs to be built to spec

**Files to create**:
- `lib/services/transitions.ts` - Single transition map
- `lib/services/requests.ts` - All CRUD with concurrency control
- `lib/errors/domain.ts` - DomainError class and mapper
- `lib/validations/request.ts` - Zod schemas (exists but needs refund rule)
- `tests/services/` - Vitest integration tests against real DB

**Key Requirements**:
- Conditional updates (updateMany with status check)
- P2002 → 409 mapping
- Reference generation in transaction
- Duplicate checking
- All business rules enforced

**Commit**: "Business rule enforcement"

### Phase 3: API
**Existing**: Basic routes exist
**Needs**: Complete rewrite to spec

**Files to modify/create**:
- All `/api/requests/**` routes
- Proper status codes (200, 201, 400, 404, 409, 500)
- Query parameter validation with Zod enums
- Pagination with stable ordering (id tiebreaker)
- Error mapper integration

**Commits**: "Request API implementation", "Search, filtering, sorting and pagination"

### Phase 4: Seed Data
**Existing**: Basic seed exists
**Needs**: Rewrite to spec

**File to modify**:
- `prisma/seed.ts`
- Create through service layer
- Idempotent with --reset flag
- 30+ requests covering all combinations
- Use seed.example domain for identification

**Commit**: "Seed data"

### Phase 5: Frontend
**Existing**: Basic UI exists
**Needs**: Complete rewrite to spec

**Files to modify/create**:
- Sidebar layout (responsive at 375px)
- Dashboard with 6 stat cards
- Search with 300ms debounce
- URL-based state
- Loading/empty/error states
- Toast notifications
- Request detail with action restrictions
- Removal confirmation dialog
- Verify at 375px with screenshots

**Commits**: "Dashboard UI", "Request details and notes"

### Phase 6: Tests and Verification
**Files to create**:
- `scripts/verify-api.sh` - curl workflow tests
- Comprehensive Vitest integration tests
- Test all constraints and rules

**Actions**:
- Run typecheck, lint, test suite, build
- Verify data persistence after restart
- Record all outputs

**Commit**: "Tests"

### Phase 7: Documentation
**Files to modify**:
- `README.md` - Complete rewrite to spec
- Document error codes table
- API reference
- Deployment steps for Vercel + Neon

**Commit**: "Documentation and deployment preparation"

## Current State Assessment

**Working**:
- Next.js 16 with App Router
- TypeScript strict mode
- Tailwind CSS
- Basic Prisma schema
- PostgreSQL running

**Needs Complete Rework**:
- Database schema (missing ReferenceSequence, constraints)
- Testing framework (Jest → Vitest)
- Business logic (not built to spec)
- API (doesn't meet requirements)
- Seed (not idempotent, doesn't use service layer)
- Frontend (missing requirements)

## Next Steps

1. Stop dev server if running
2. Install Vitest, remove Jest
3. Rewrite schema with ReferenceSequence
4. Create hand-written migration
5. Verify constraints
6. Build business logic layer
7. Write and run tests
8. Rebuild API layer
9. Rewrite seed
10. Rebuild frontend
11. Final verification
12. Documentation

## Time Estimate

Based on spec requirements: 6-8 hours for complete implementation following all requirements.
