-- Test 1: Quantity must be positive
INSERT INTO "ReturnRequest" (
  id, reference, "customerName", "customerEmail", "customerPhone",
  "orderNumber", "itemName", "itemSku", quantity, reason, status, "createdAt", "updatedAt"
) VALUES (
  gen_random_uuid(), 'TEST-001', 'Test', 'test@test.com', '555-0100',
  'ORD-001', 'Item', 'SKU-001', 0, 'DEFECTIVE', 'OPEN', NOW(), NOW()
);
-- Expected: ERROR violates check constraint "ReturnRequest_positive_quantity"

-- Test 2: APPROVED requires resolution
INSERT INTO "ReturnRequest" (
  id, reference, "customerName", "customerEmail", "customerPhone",
  "orderNumber", "itemName", "itemSku", quantity, reason, status, "createdAt", "updatedAt"
) VALUES (
  gen_random_uuid(), 'TEST-002', 'Test', 'test@test.com', '555-0100',
  'ORD-002', 'Item', 'SKU-002', 1, 'DEFECTIVE', 'APPROVED', NOW(), NOW()
);
-- Expected: ERROR violates check constraint "ReturnRequest_resolution_required"

-- Test 3: REFUND requires positive refundAmount
INSERT INTO "ReturnRequest" (
  id, reference, "customerName", "customerEmail", "customerPhone",
  "orderNumber", "itemName", "itemSku", quantity, reason, status, resolution, "createdAt", "updatedAt"
) VALUES (
  gen_random_uuid(), 'TEST-003', 'Test', 'test@test.com', '555-0100',
  'ORD-003', 'Item', 'SKU-003', 1, 'DEFECTIVE', 'APPROVED', 'REFUND', NOW(), NOW()
);
-- Expected: ERROR violates check constraint "ReturnRequest_refund_amount_required"

-- Test 4: REPLACEMENT requires NULL refundAmount
INSERT INTO "ReturnRequest" (
  id, reference, "customerName", "customerEmail", "customerPhone",
  "orderNumber", "itemName", "itemSku", quantity, reason, status, resolution, "refundAmount", "createdAt", "updatedAt"
) VALUES (
  gen_random_uuid(), 'TEST-004', 'Test', 'test@test.com', '555-0100',
  'ORD-004', 'Item', 'SKU-004', 1, 'DEFECTIVE', 'APPROVED', 'REPLACEMENT', 50.00, NOW(), NOW()
);
-- Expected: ERROR violates check constraint "ReturnRequest_refund_amount_null"

-- Test 5: Duplicate live requests (same order + item)
INSERT INTO "ReturnRequest" (
  id, reference, "customerName", "customerEmail", "customerPhone",
  "orderNumber", "itemName", "itemSku", quantity, reason, status, "createdAt", "updatedAt"
) VALUES (
  gen_random_uuid(), 'TEST-005', 'Test', 'test@test.com', '555-0100',
  'ORD-DUP', 'Item', 'SKU-DUP', 1, 'DEFECTIVE', 'OPEN', NOW(), NOW()
);

INSERT INTO "ReturnRequest" (
  id, reference, "customerName", "customerEmail", "customerPhone",
  "orderNumber", "itemName", "itemSku", quantity, reason, status, "createdAt", "updatedAt"
) VALUES (
  gen_random_uuid(), 'TEST-006', 'Test', 'test@test.com', '555-0100',
  'ORD-DUP', 'Item', 'SKU-DUP', 1, 'DEFECTIVE', 'OPEN', NOW(), NOW()
);
-- Expected: ERROR duplicate key value violates unique constraint "ReturnRequest_unique_live_order_item"

-- Test 6: Try to update a note
INSERT INTO "ReturnRequest" (
  id, reference, "customerName", "customerEmail", "customerPhone",
  "orderNumber", "itemName", "itemSku", quantity, reason, status, "createdAt", "updatedAt"
) VALUES (
  'a0000000-0000-0000-0000-000000000001'::uuid, 'TEST-NOTE', 'Test', 'test@test.com', '555-0100',
  'ORD-NOTE', 'Item', 'SKU-NOTE', 1, 'DEFECTIVE', 'OPEN', NOW(), NOW()
);

INSERT INTO "ReturnNote" (id, "requestId", content, "authorName", "createdAt")
VALUES (gen_random_uuid(), 'a0000000-0000-0000-0000-000000000001'::uuid, 'Test note', 'Agent', NOW());

UPDATE "ReturnNote" SET content = 'Modified' WHERE "requestId" = 'a0000000-0000-0000-0000-000000000001'::uuid;
-- Expected: ERROR ReturnNote records cannot be updated
