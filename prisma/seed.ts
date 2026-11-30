import { PrismaClient, RequestStatus, ReturnReason, Resolution } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  // Clear existing data
  await prisma.returnNote.deleteMany();
  await prisma.returnRequest.deleteMany();

  console.log('✅ Cleared existing data');

  const customers = [
    { name: 'John Smith', email: 'john.smith@email.com', phone: '+1-555-0101' },
    { name: 'Sarah Johnson', email: 'sarah.j@email.com', phone: '+1-555-0102' },
    { name: 'Michael Brown', email: 'mbrown@email.com', phone: '+1-555-0103' },
    { name: 'Emily Davis', email: 'emily.davis@email.com', phone: '+1-555-0104' },
    { name: 'David Wilson', email: 'dwilson@email.com', phone: '+1-555-0105' },
    { name: 'Jennifer Martinez', email: 'jmartinez@email.com', phone: '+1-555-0106' },
    { name: 'Robert Anderson', email: 'robert.a@email.com', phone: '+1-555-0107' },
    { name: 'Lisa Taylor', email: 'lisa.taylor@email.com', phone: '+1-555-0108' },
    { name: 'James Thomas', email: 'jthomas@email.com', phone: '+1-555-0109' },
    { name: 'Maria Garcia', email: 'mgarcia@email.com', phone: '+1-555-0110' },
  ];

  const items = [
    { name: 'Wireless Bluetooth Headphones', sku: 'AUDIO-WH-001' },
    { name: 'Leather Laptop Bag', sku: 'BAG-LTH-002' },
    { name: 'Stainless Steel Water Bottle', sku: 'BTL-SS-003' },
    { name: 'Mechanical Keyboard RGB', sku: 'KB-MECH-004' },
    { name: 'USB-C Hub Adapter', sku: 'TECH-HUB-005' },
    { name: 'Wireless Mouse Ergonomic', sku: 'MOUSE-WL-006' },
    { name: 'Portable Phone Charger', sku: 'CHRG-PORT-007' },
    { name: 'Noise Cancelling Earbuds', sku: 'AUDIO-NC-008' },
    { name: 'Laptop Stand Aluminum', sku: 'DESK-STND-009' },
    { name: 'Webcam HD 1080p', sku: 'CAM-HD-010' },
    { name: 'Desk Lamp LED', sku: 'LAMP-LED-011' },
    { name: 'Phone Case Protective', sku: 'CASE-PH-012' },
    { name: 'Smart Watch Fitness', sku: 'WATCH-FIT-013' },
    { name: 'External SSD 1TB', sku: 'STOR-SSD-014' },
    { name: 'Monitor Screen Protector', sku: 'PROT-MON-015' },
  ];

  const reasons: ReturnReason[] = [
    'DEFECTIVE',
    'WRONG_ITEM',
    'NOT_AS_DESCRIBED',
    'NO_LONGER_NEEDED',
    'SIZE_ISSUE',
    'DAMAGED_IN_SHIPPING',
    'OTHER',
  ];

  const statuses: RequestStatus[] = ['OPEN', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'COMPLETED'];

  const requests = [];
  let referenceCounter = 1;

  // Generate 35 requests with various statuses
  for (let i = 0; i < 35; i++) {
    const customer = customers[i % customers.length];
    const item = items[i % items.length];
    const reason = reasons[i % reasons.length];
    const status = statuses[i % statuses.length];
    const orderNumber = `ORD-2026-${String(1000 + i).padStart(4, '0')}`;
    const reference = `RD-2026-${String(referenceCounter).padStart(4, '0')}`;
    referenceCounter++;

    // Determine resolution and refund amount based on status
    let resolution: Resolution | null = null;
    let refundAmount: number | null = null;

    if (status === 'APPROVED' || status === 'COMPLETED') {
      const resolutions: Resolution[] = ['REFUND', 'REPLACEMENT', 'STORE_CREDIT'];
      resolution = resolutions[i % resolutions.length];

      if (resolution === 'REFUND') {
        refundAmount = parseFloat((29.99 + Math.random() * 200).toFixed(2));
      }
    }

    // Create date variations
    const daysAgo = Math.floor(Math.random() * 30);
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - daysAgo);

    const request = await prisma.returnRequest.create({
      data: {
        reference,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        orderNumber,
        itemName: item.name,
        itemSku: item.sku,
        quantity: Math.floor(Math.random() * 3) + 1,
        reason,
        status,
        resolution,
        refundAmount,
        createdAt,
        updatedAt: createdAt,
      },
    });

    requests.push(request);

    // Add notes to some requests
    if (i % 3 === 0) {
      const noteCount = Math.floor(Math.random() * 3) + 1;
      for (let j = 0; j < noteCount; j++) {
        const noteDate = new Date(createdAt);
        noteDate.setHours(noteDate.getHours() + j * 2);

        const noteContents = [
          'Customer contacted via email to confirm return details.',
          'Item received at warehouse. Inspection in progress.',
          'Refund processed. Customer should receive funds in 3-5 business days.',
          'Replacement item shipped. Tracking number: TRK123456789.',
          'Quality team confirmed the defect. Approved for full refund.',
          'Customer requested store credit instead of refund.',
          'Issue escalated to management for review.',
          'Received photos of damaged item from customer.',
          'Verifying with supplier about recurring defect reports.',
          'Customer satisfaction team following up.',
        ];

        await prisma.returnNote.create({
          data: {
            requestId: request.id,
            content: noteContents[j % noteContents.length],
            authorName: ['Agent Smith', 'Agent Johnson', 'Agent Williams'][j % 3],
            createdAt: noteDate,
          },
        });
      }
    }
  }

  console.log(`✅ Created ${requests.length} return requests with notes`);

  // Display statistics
  const stats = {
    total: await prisma.returnRequest.count(),
    open: await prisma.returnRequest.count({ where: { status: 'OPEN' } }),
    inReview: await prisma.returnRequest.count({ where: { status: 'IN_REVIEW' } }),
    approved: await prisma.returnRequest.count({ where: { status: 'APPROVED' } }),
    completed: await prisma.returnRequest.count({ where: { status: 'COMPLETED' } }),
    rejected: await prisma.returnRequest.count({ where: { status: 'REJECTED' } }),
    totalNotes: await prisma.returnNote.count(),
  };

  console.log('\n📊 Database Statistics:');
  console.log(`   Total Requests: ${stats.total}`);
  console.log(`   Open: ${stats.open}`);
  console.log(`   In Review: ${stats.inReview}`);
  console.log(`   Approved: ${stats.approved}`);
  console.log(`   Completed: ${stats.completed}`);
  console.log(`   Rejected: ${stats.rejected}`);
  console.log(`   Total Notes: ${stats.totalNotes}`);
  console.log('\n🎉 Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
