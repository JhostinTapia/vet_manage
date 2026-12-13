import { INVENTORY_DEMO } from '../inventory.seed.ts';

type PurchaseOrderDemoTransaction = {
  supplier: {
    upsert(args: {
      where: { ruc: string };
      update: { businessName: string; isActive: true };
      create: { businessName: string; ruc: string; isActive: true };
    }): Promise<{ id: string }>;
  };
  product: {
    findUnique(args: {
      where: { code: string };
      select: { id: true };
    }): Promise<{ id: string } | null>;
  };
  purchaseOrder: {
    findFirst(args: {
      where: {
        supplierId: string;
        status: { in: ('PENDING' | 'PARTIALLY_RECEIVED')[] };
        items: { some: { productId: { in: string[] } } };
      };
      select: { id: true };
    }): Promise<{ id: string } | null>;
    create(args: {
      data: {
        supplierId: string;
        status: 'PENDING';
        total: number;
        items: {
          create: {
            productId: string;
            quantity: number;
            unitPrice: number;
            subtotal: number;
          }[];
        };
      };
      select: { id: true };
    }): Promise<{ id: string }>;
  };
};

type PurchaseOrderDemoSeedClient = {
  $transaction<T>(callback: (transaction: PurchaseOrderDemoTransaction) => Promise<T>): Promise<T>;
};

export const HU28_PURCHASE_ORDER_DEMO = {
  supplier: {
    businessName: 'Proveedor demo HU-28',
    ruc: '1799999999001',
  },
  items: [
    { productCode: 'PR-DEMO-001', quantity: 10 },
    { productCode: 'PR-DEMO-003', quantity: 6 },
  ],
} as const;

export async function seedHu28PurchaseOrder(prisma: PurchaseOrderDemoSeedClient) {
  return prisma.$transaction(async (tx) => {
    const supplier = await tx.supplier.upsert({
      where: { ruc: HU28_PURCHASE_ORDER_DEMO.supplier.ruc },
      update: { businessName: HU28_PURCHASE_ORDER_DEMO.supplier.businessName, isActive: true },
      create: { ...HU28_PURCHASE_ORDER_DEMO.supplier, isActive: true },
    });

    const items = [];
    for (const definition of HU28_PURCHASE_ORDER_DEMO.items) {
      const productDefinition = INVENTORY_DEMO.products.find(({ code }) => code === definition.productCode);
      if (!productDefinition) throw new Error(`Producto demo no definido: ${definition.productCode}`);

      const product = await tx.product.findUnique({
        where: { code: definition.productCode },
        select: { id: true },
      });
      if (!product) throw new Error(`Producto demo no encontrado: ${definition.productCode}`);

      const subtotal = Math.round(productDefinition.unitPrice * 100) * definition.quantity;
      items.push({
        productId: product.id,
        quantity: definition.quantity,
        unitPrice: productDefinition.unitPrice,
        subtotal: subtotal / 100,
      });
    }

    const existingOrder = await tx.purchaseOrder.findFirst({
      where: {
        supplierId: supplier.id,
        status: { in: ['PENDING', 'PARTIALLY_RECEIVED'] },
        items: { some: { productId: { in: items.map(({ productId }) => productId) } } },
      },
      select: { id: true },
    });
    if (existingOrder) return { orderCreated: false };

    const totalCents = items.reduce((total, item) => total + Math.round(item.subtotal * 100), 0);
    await tx.purchaseOrder.create({
      data: {
        supplierId: supplier.id,
        status: 'PENDING',
        total: totalCents / 100,
        items: { create: items },
      },
      select: { id: true },
    });

    return { orderCreated: true };
  });
}
