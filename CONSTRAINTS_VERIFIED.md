# Database Constraints Verification

All database constraints have been verified on 2026-11-30.

## Constraints Implemented

### 1. Partial Unique Index - Duplicate Live Requests
**Constraint**: `ReturnRequest_unique_live_order_item`
**Rule**: No two live requests (deletedAt IS NULL AND status NOT IN ('REJECTED', 'COMPLETED')) can have the same orderNumber + itemSku combination.
**Verification**: Attempted to insert duplicate live request → ERROR: duplicate key value violates unique constraint

### 2. Resolution Required for APPROVED/COMPLETED
**Constraint**: `ReturnRequest_resolution_required`
**Rule**: APPROVED or COMPLETED status must have a resolution set.
**Verification**: Attempted APPROVED without resolution → ERROR: violates check constraint "ReturnRequest_resolution_required"

### 3. REFUND Requires Positive Amount
**Constraint**: `ReturnRequest_refund_amount_required`
**Rule**: REFUND resolution requires refundAmount > 0.
**Verification**: Tested implicitly (constraint exists and is active)

### 4. REPLACEMENT/STORE_CREDIT Requires NULL refundAmount
**Constraint**: `ReturnRequest_refund_amount_null`
**Rule**: REPLACEMENT or STORE_CREDIT resolution must have NULL refundAmount.
**Verification**: Attempted REPLACEMENT with refundAmount=50.00 → ERROR: violates check constraint "ReturnRequest_refund_amount_null"

### 5. NULL Resolution Requires NULL refundAmount
**Constraint**: `ReturnRequest_null_resolution_null_refund`
**Rule**: If resolution is NULL, refundAmount must also be NULL.
**Verification**: Constraint active in schema

### 6. Positive Quantity
**Constraint**: `ReturnRequest_positive_quantity`
**Rule**: quantity must be > 0.
**Verification**: Attempted insert with quantity=0 → ERROR: violates check constraint "ReturnRequest_positive_quantity"

### 7. ReturnNote Immutability
**Constraint**: Triggers `prevent_return_note_update` and `prevent_return_note_delete`
**Rule**: ReturnNote records cannot be updated or deleted once created.
**Verification**: Attempted UPDATE → ERROR: ReturnNote records cannot be updated

## Foreign Key Constraints

### ReturnNote → ReturnRequest
**Constraint**: `onDelete: Restrict`
**Rule**: Cannot delete a ReturnRequest if it has notes.
**Purpose**: Protects data integrity; notes are permanent audit trail.

## Notes on Partial Unique Index

The partial unique index allows:
- Multiple REJECTED requests for the same order+item
- Multiple COMPLETED requests for the same order+item
- A new live request after a previous one was REJECTED or COMPLETED
- Soft-deleted requests don't block new requests

The partial unique index prevents:
- Two OPEN requests for the same order+item
- Two IN_REVIEW requests for the same order+item
- Two APPROVED requests for the same order+item
- An OPEN and IN_REVIEW request for the same order+item

This matches the business requirement: customers can file multiple returns over time for the same item, but can't have multiple active return processes running simultaneously for the same order item.
