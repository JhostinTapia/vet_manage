import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProcedureTypesRepository } from '../repositories/procedure-types.repository.js';
import { RegisterProcedureTypeService } from './register-procedure-type.service.js';

const ACTOR_ID = 'user-1';
const tx = { name: 'tx' };

describe('RegisterProcedureTypeService', () => {
  const findByName = vi.fn();
  const create = vi.fn();
  const audit = { record: vi.fn(async () => undefined) };
  const prisma = { $transaction: vi.fn(async (run: (client: unknown) => unknown) => run(tx)) };
  let service: RegisterProcedureTypeService;

  beforeEach(() => {
    vi.resetAllMocks();
    findByName.mockResolvedValue(null);
    create.mockImplementation(async (data) => ({
      id: 'pt-1',
      isActive: true,
      ...data,
      description: data.description?.trim() || null,
    }));
    service = new RegisterProcedureTypeService(
      { findByName, create } as unknown as ProcedureTypesRepository,
      prisma as never,
      audit as never,
    );
  });

  it('creates a normalized, active type with an optional description and audit entry', async () => {
    const result = await service.execute({ name: '  Cirugía  ', description: '  Procedimientos quirúrgicos  ' }, ACTOR_ID);

    expect(findByName).toHaveBeenCalledWith('Cirugía');
    expect(create).toHaveBeenCalledWith({ name: 'Cirugía', description: '  Procedimientos quirúrgicos  ' }, tx);
    expect(result).toMatchObject({ name: 'Cirugía', description: 'Procedimientos quirúrgicos', isActive: true });
    expect(audit.record).toHaveBeenCalledWith(tx, {
      actorId: ACTOR_ID,
      action: 'Registrar',
      module: 'Tipos de procedimiento',
      affectedRecord: 'Cirugía',
    });
  });

  it.each(['', '   '])('rejects an empty name (%j)', async (name) => {
    await expect(service.execute({ name }, ACTOR_ID)).rejects.toMatchObject({
      statusCode: 400,
      message: 'El nombre es obligatorio',
    });
    expect(findByName).not.toHaveBeenCalled();
  });

  it('rejects case-insensitive duplicates', async () => {
    findByName.mockResolvedValue({ id: 'existing', name: 'Eutanasia' });

    await expect(service.execute({ name: 'eUTANASIA' }, ACTOR_ID)).rejects.toMatchObject({
      statusCode: 409,
      message: 'La categoría "eUTANASIA" ya existe',
    });
    expect(create).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('maps a uniqueness race to a conflict', async () => {
    create.mockRejectedValue({ code: 'P2002' });

    await expect(service.execute({ name: 'Imagenología' }, ACTOR_ID)).rejects.toMatchObject({ statusCode: 409 });
  });
});
