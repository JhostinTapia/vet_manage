import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { PERMISSIONS_METADATA } from '../../identity/decorators/require-permissions.decorator.js';
import { ProcedureTypesController } from '../routes/procedure-types.controller.js';
import {
  ChangeProcedureTypeStatusService,
  PROCEDURE_TYPE_STATUS_MESSAGES,
} from './change-procedure-type-status.service.js';

function build(isActive = true) {
  const existing = {
    id: 'pt-1',
    name: 'Cirugía',
    description: 'Procedimientos quirúrgicos',
    isActive,
    createdAt: new Date('2026-12-01T00:00:00Z'),
    updatedAt: new Date('2026-12-01T00:00:00Z'),
  };
  const tx = { procedureType: { findUnique: vi.fn().mockResolvedValue(existing) } };
  const procedureTypesRepository = {
    findById: vi.fn(async () => existing),
    updateStatusIfCurrent: vi.fn(async () => ({ count: 1 })),
  };
  const prisma = { $transaction: vi.fn(async (run: (client: typeof tx) => Promise<unknown>) => run(tx)) };
  const audit = { record: vi.fn(async () => undefined) };
  const service = new ChangeProcedureTypeStatusService(procedureTypesRepository as never, prisma as never, audit as never);
  return { service, procedureTypesRepository, audit, tx, existing };
}

describe('ChangeProcedureTypeStatusService (HU-38)', () => {
  it('inactiva un tipo activo y audita en la misma transacción', async () => {
    const { service, procedureTypesRepository, audit, tx } = build(true);

    const result = await service.execute('pt-1', false, 'u-admin');

    expect(result.message).toBe(PROCEDURE_TYPE_STATUS_MESSAGES.inactivated);
    expect(result.procedureType).toMatchObject({ id: 'pt-1', name: 'Cirugía', isActive: false });
    expect(procedureTypesRepository.findById).toHaveBeenCalledWith('pt-1', tx);
    expect(procedureTypesRepository.updateStatusIfCurrent).toHaveBeenCalledWith('pt-1', true, false, tx);
    expect(audit.record).toHaveBeenCalledWith(tx, {
      actorId: 'u-admin',
      action: 'Inactivar',
      module: 'Tipos de procedimiento',
      affectedRecord: 'Cirugía',
      previousValue: { status: 'Activo' },
      newValue: { status: 'Inactivo' },
    });
  });

  it('activa un tipo inactivo y audita', async () => {
    const { service, procedureTypesRepository, audit, tx } = build(false);

    const result = await service.execute('pt-1', true, 'u-admin');

    expect(result.message).toBe(PROCEDURE_TYPE_STATUS_MESSAGES.activated);
    expect(result.procedureType.isActive).toBe(true);
    expect(procedureTypesRepository.updateStatusIfCurrent).toHaveBeenCalledWith('pt-1', false, true, tx);
    expect(audit.record).toHaveBeenCalledWith(tx, expect.objectContaining({
      action: 'Activar',
      previousValue: { status: 'Inactivo' },
      newValue: { status: 'Activo' },
    }));
  });

  it('rechaza inactivar un tipo que ya está inactivo', async () => {
    const { service, procedureTypesRepository, audit } = build(false);

    await expect(service.execute('pt-1', false, 'u-admin')).rejects.toMatchObject({
      statusCode: 409,
      message: PROCEDURE_TYPE_STATUS_MESSAGES.alreadyInactive,
    });
    expect(procedureTypesRepository.updateStatusIfCurrent).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('rechaza con 409 cuando otro cambio concurrente ganó la carrera (DEF-S3-14)', async () => {
    const { service, procedureTypesRepository, audit, tx } = build(true);
    procedureTypesRepository.updateStatusIfCurrent.mockResolvedValue({ count: 0 });

    await expect(service.execute('pt-1', false, 'u-admin')).rejects.toMatchObject({
      statusCode: 409,
      message: PROCEDURE_TYPE_STATUS_MESSAGES.alreadyInactive,
    });
    expect(procedureTypesRepository.updateStatusIfCurrent).toHaveBeenCalledWith('pt-1', true, false, tx);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('rechaza con 409 cuando otro cambio concurrente ganó la carrera al activar (DEF-S3-14)', async () => {
    const { service, procedureTypesRepository, audit, tx } = build(false);
    procedureTypesRepository.updateStatusIfCurrent.mockResolvedValue({ count: 0 });

    await expect(service.execute('pt-1', true, 'u-admin')).rejects.toMatchObject({
      statusCode: 409,
      message: PROCEDURE_TYPE_STATUS_MESSAGES.alreadyActive,
    });
    expect(procedureTypesRepository.updateStatusIfCurrent).toHaveBeenCalledWith('pt-1', false, true, tx);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('responde 404 si el tipo de procedimiento no existe', async () => {
    const { service, procedureTypesRepository, audit } = build();
    procedureTypesRepository.findById.mockResolvedValue(null);

    await expect(service.execute('pt-x', false, 'u-admin')).rejects.toMatchObject({
      statusCode: 404,
      message: PROCEDURE_TYPE_STATUS_MESSAGES.notFound,
    });
    expect(procedureTypesRepository.updateStatusIfCurrent).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });
});

describe('ProcedureTypesController status change (HU-38)', () => {
  const procedureType = { id: 'pt-1', name: 'Cirugía', isActive: false };

  function controller() {
    const changeStatusService = {
      execute: vi.fn(async () => ({ message: PROCEDURE_TYPE_STATUS_MESSAGES.inactivated, procedureType })),
    };
    const instance = new ProcedureTypesController({} as never, {} as never, changeStatusService as never);
    return { instance, changeStatusService };
  }

  it('exige el permiso procedure-types:inactivate en las rutas de cambio de estado', () => {
    const changeStatusMethod = Object.getOwnPropertyDescriptor(ProcedureTypesController.prototype, 'changeStatus')?.value;
    const inactivateMethod = Object.getOwnPropertyDescriptor(ProcedureTypesController.prototype, 'inactivate')?.value;
    const activateMethod = Object.getOwnPropertyDescriptor(ProcedureTypesController.prototype, 'activate')?.value;

    expect(Reflect.getMetadata(PERMISSIONS_METADATA, changeStatusMethod as object)).toEqual(['procedure-types:inactivate']);
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, inactivateMethod as object)).toEqual(['procedure-types:inactivate']);
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, activateMethod as object)).toEqual(['procedure-types:inactivate']);
  });

  it('delega con el usuario autenticado y responde con el tipo y el mensaje', async () => {
    const { instance, changeStatusService } = controller();

    const result = await instance.changeStatus('pt-1', { isActive: false }, { user: { id: 'u-admin' } } as never);

    expect(changeStatusService.execute).toHaveBeenCalledWith('pt-1', false, 'u-admin');
    expect(result).toMatchObject({ success: true, message: PROCEDURE_TYPE_STATUS_MESSAGES.inactivated, data: procedureType });
  });

  it('rechaza la petición sin usuario autenticado', async () => {
    const { instance, changeStatusService } = controller();

    await expect(instance.changeStatus('pt-1', { isActive: true }, {} as never)).rejects.toMatchObject({ statusCode: 401 });
    expect(changeStatusService.execute).not.toHaveBeenCalled();
  });
});
