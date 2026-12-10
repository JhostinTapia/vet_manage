import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { PrismaService } from '../../src/infrastructure/database/prisma/prisma.service.js';
import { BranchRepository } from '../../src/modules/scheduling/branches/repositories/branch.repository.js';

const prefix = `Sucursal QA ${randomUUID()}`;
let prisma: PrismaService;
let repository: BranchRepository;

beforeAll(async () => {
  process.env.DATABASE_URL ??= 'postgresql://vetmanage:vetmanage_dev_password@localhost:55432/vet_manage?schema=public';
  prisma = new PrismaService();
  await prisma.$connect();
  repository = new BranchRepository(prisma);
});

afterAll(async () => {
  if (!prisma) return;
  try {
    await prisma.sucursal.deleteMany({ where: { nombre: { startsWith: prefix, mode: 'insensitive' } } });
  } finally {
    await prisma.$disconnect();
  }
});

it('acepta una sola alta concurrente cuando el nombre solo cambia de mayúsculas', async () => {
  const nombre = `${prefix} Norte`;
  const direccion = 'Dirección de prueba';
  const results = await Promise.allSettled([
    repository.create({ nombre, direccion }),
    repository.create({ nombre: nombre.toUpperCase(), direccion }),
  ]);

  expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1);
  expect(results.find((result) => result.status === 'rejected')).toMatchObject({
    reason: { statusCode: 409, code: 'BRANCH_DUPLICATED' },
  });
  expect(await prisma.sucursal.count({ where: { nombre: { equals: nombre, mode: 'insensitive' } } })).toBe(1);
});

it('conserva el nombre anterior si la edición reutiliza el nombre de otra sucursal', async () => {
  const nombre = `${prefix} Centro`;
  const direccion = 'Dirección de prueba';
  const first = await repository.create({ nombre, direccion });
  const second = await repository.create({ nombre: `${prefix} Sur`, direccion });

  await expect(repository.updateManagedBranch(second.id, { nombre: first.nombre.toUpperCase(), direccion }))
    .rejects.toMatchObject({ statusCode: 409, code: 'BRANCH_DUPLICATED' });
  expect(await repository.findManagedBranchById(second.id)).toMatchObject({ nombre: second.nombre, direccion });
});
