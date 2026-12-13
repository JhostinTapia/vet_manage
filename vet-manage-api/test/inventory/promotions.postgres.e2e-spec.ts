import { PrismaPg } from '@prisma/adapter-pg';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import { PromotionsService } from '../../src/modules/inventory/services/promotions.service.js';

// Never falls back to DATABASE_URL; the explicit target must be a test database.
const connectionString = process.env.INVENTORY_TEST_DATABASE_URL;

function addUtcDays(date: Date, days: number) {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

describe.skipIf(!connectionString)('HU-13 concurrency with isolated PostgreSQL', () => {
  let prisma: PrismaClient;
  let service: PromotionsService;
  let batchId: string;
  let productId: string;
  let categoryId: string;
  let brandId: string;
  const prefix = `HU13-${randomUUID()}`;

  beforeAll(async () => {
    if (!connectionString || !new URL(connectionString).pathname.toLowerCase().includes('test')) {
      throw new Error('INVENTORY_TEST_DATABASE_URL debe apuntar a una base de pruebas');
    }
    prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
    await prisma.$connect();
    service = new PromotionsService(prisma as never);
    categoryId = (await prisma.category.create({ data: { name: `${prefix}-category` } })).id;
    brandId = (await prisma.marca.create({ data: { name: `${prefix}-brand` } })).id;
    const product = await prisma.product.create({
      data: {
        code: `${prefix}-product`,
        name: `${prefix} alimento`,
        unitPrice: '20.00',
        categoryId,
        brandId,
        batches: {
          create: {
            code: `${prefix}-batch`,
            expirationDate: new Date(`${addUtcDays(new Date(), 20)}T00:00:00.000Z`),
            initialQuantity: 10,
            availableQuantity: 10,
          },
        },
      },
      include: { batches: true },
    });
    productId = product.id;
    batchId = product.batches[0].id;
  });

  afterAll(async () => {
    if (!prisma) return;
    if (batchId) await prisma.promotion.deleteMany({ where: { batchId } });
    if (productId) await prisma.batch.deleteMany({ where: { productId } });
    if (productId) await prisma.product.delete({ where: { id: productId } });
    if (categoryId) await prisma.category.delete({ where: { id: categoryId } });
    if (brandId) await prisma.marca.delete({ where: { id: brandId } });
    await prisma.$disconnect();
  });

  it('serializes simultaneous overlapping registrations for the same lot', async () => {
    const startDate = addUtcDays(new Date(), 1);
    const endDate = addUtcDays(new Date(), 5);
    const input = { batchId, percentage: '10', startDate, endDate };

    const results = await Promise.allSettled([service.create(input), service.create(input)]);
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
    const rejected = results.find((result) => result.status === 'rejected');
    expect(rejected).toMatchObject({
      status: 'rejected',
      reason: { statusCode: 409, message: 'El lote ya tiene una promoción registrada para ese período' },
    });
    await expect(prisma.promotion.count({ where: { batchId } })).resolves.toBe(1);
  });
});
