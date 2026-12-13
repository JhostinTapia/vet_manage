import { describe, expect, it, vi } from 'vitest';
import { HU28_PURCHASE_ORDER_DEMO, seedHu28PurchaseOrder } from './hu-28-purchase-order.seed.js';

function createPrismaMock(existingOrder: { id: string } | null = null) {
  const tx = {
    supplier: {
      upsert: vi.fn(async () => ({ id: 'supplier-demo' })),
    },
    product: {
      findUnique: vi.fn(async ({ where }: { where: { code: string } }) => ({ id: `product-${where.code}` })),
    },
    purchaseOrder: {
      findFirst: vi.fn(async () => existingOrder),
      create: vi.fn(async () => ({ id: 'order-demo' })),
    },
  };
  const prisma = {
    $transaction: vi.fn((callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx)),
  };
  return { prisma, tx };
}

describe('HU-28 purchase order demo seed', () => {
  it('creates an active supplier and an open order with demo products', async () => {
    const { prisma, tx } = createPrismaMock();

    const result = await seedHu28PurchaseOrder(prisma as never);

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.supplier.upsert).toHaveBeenCalledWith({
      where: { ruc: HU28_PURCHASE_ORDER_DEMO.supplier.ruc },
      update: { businessName: HU28_PURCHASE_ORDER_DEMO.supplier.businessName, isActive: true },
      create: { ...HU28_PURCHASE_ORDER_DEMO.supplier, isActive: true },
    });
    expect(tx.purchaseOrder.create).toHaveBeenCalledWith({
      data: {
        supplierId: 'supplier-demo',
        status: 'PENDING',
        total: 367.5,
        items: {
          create: [
            { productId: 'product-PR-DEMO-001', quantity: 10, unitPrice: 25.5, subtotal: 255 },
            { productId: 'product-PR-DEMO-003', quantity: 6, unitPrice: 18.75, subtotal: 112.5 },
          ],
        },
      },
      select: { id: true },
    });
    expect(result).toEqual({ orderCreated: true });
  });

  it('does not create another order while the demo supplier has an open one', async () => {
    const { prisma, tx } = createPrismaMock({ id: 'existing-order' });

    const result = await seedHu28PurchaseOrder(prisma as never);

    expect(tx.purchaseOrder.findFirst).toHaveBeenCalledWith({
      where: {
        supplierId: 'supplier-demo',
        status: { in: ['PENDING', 'PARTIALLY_RECEIVED'] },
        items: { some: { productId: { in: ['product-PR-DEMO-001', 'product-PR-DEMO-003'] } } },
      },
      select: { id: true },
    });
    expect(tx.purchaseOrder.create).not.toHaveBeenCalled();
    expect(result).toEqual({ orderCreated: false });
  });
});
