import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ProceduresRepository } from '../repositories/procedures.repository.js';
import { RegisterProcedureService } from './register-procedure.service.js';

const actorId = 'user-1';
const type = { id: 'type-1', name: 'Cirugía', isActive: true };
const activeService = { id: 'svc-1', nombre: 'Cirugía menor', duracionMaximaMin: 120, estado: true };
const tx = { marker: 'tx' };

describe('RegisterProcedureService', () => {
  const findProcedureType = vi.fn();
  const findAgendaService = vi.fn();
  const findByNameInType = vi.fn();
  const findActiveProducts = vi.fn();
  const create = vi.fn();
  const audit = { record: vi.fn(async () => undefined) };
  const prisma = { $transaction: vi.fn(async (run: (client: unknown) => unknown) => run(tx)) };
  let service: RegisterProcedureService;

  beforeEach(() => {
    vi.resetAllMocks();
    findProcedureType.mockResolvedValue(type);
    findAgendaService.mockResolvedValue(activeService);
    findByNameInType.mockResolvedValue(null);
    findActiveProducts.mockResolvedValue([{ id: 'product-1' }]);
    create.mockResolvedValue({
      id: 'procedure-1',
      name: 'Castración Felina',
      basePrice: 75,
      requiresHospitalization: false,
      procedureType: { id: type.id, name: type.name },
      servicio: { id: activeService.id, nombre: activeService.nombre, duracionMaximaMin: 120 },
      supplies: [{ productId: 'product-1', quantity: 2 }],
    });
    service = new RegisterProcedureService(
      {
        findProcedureType,
        findAgendaService,
        findByNameInType,
        findActiveProducts,
        create,
      } as unknown as ProceduresRepository,
      prisma as never,
      audit as never,
    );
  });

  it('creates a normalized procedure without agenda service, links required supplies and audits it', async () => {
    const result = await service.execute({
      procedureTypeId: type.id,
      name: '  Castración Felina  ',
      basePrice: 75,
      prerequisites: '  Ayuno  ',
      supplies: [{ productId: 'product-1', quantity: 2 }],
    }, actorId);

    expect(findAgendaService).not.toHaveBeenCalled();
    expect(findByNameInType).toHaveBeenCalledWith(type.id, 'Castración Felina');
    expect(findActiveProducts).toHaveBeenCalledWith(['product-1']);
    expect(create).toHaveBeenCalledWith({
      procedureTypeId: type.id,
      servicioId: null,
      name: 'Castración Felina',
      description: undefined,
      basePrice: 75,
      prerequisites: '  Ayuno  ',
      requiresHospitalization: false,
      supplies: [{ productId: 'product-1', quantity: 2 }],
    }, tx);
    expect(result.id).toBe('procedure-1');
    expect(audit.record).toHaveBeenCalledWith(tx, {
      actorId,
      action: 'Registrar',
      module: 'Procedimientos',
      affectedRecord: 'Castración Felina (Cirugía)',
    });
  });

  it('creates a procedure linked to an active agenda service without creating services or tariffs', async () => {
    findActiveProducts.mockResolvedValue([]);
    await service.execute({
      procedureTypeId: type.id,
      servicioId: activeService.id,
      name: 'Esterilización canina',
      basePrice: 95,
    }, actorId);

    expect(findAgendaService).toHaveBeenCalledWith(activeService.id);
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      procedureTypeId: type.id,
      servicioId: activeService.id,
      name: 'Esterilización canina',
    }), tx);
  });

  it('responds 404 when the selected agenda service does not exist', async () => {
    findAgendaService.mockResolvedValue(null);

    await expect(service.execute({
      procedureTypeId: type.id,
      servicioId: 'svc-missing',
      name: 'Castración',
      basePrice: 75,
    }, actorId)).rejects.toMatchObject({
      statusCode: 404,
      message: 'El servicio seleccionado no existe',
    });
    expect(create).not.toHaveBeenCalled();
  });

  it('responds 409 when the selected agenda service is inactive', async () => {
    findAgendaService.mockResolvedValue({ ...activeService, estado: false });

    await expect(service.execute({
      procedureTypeId: type.id,
      servicioId: activeService.id,
      name: 'Castración',
      basePrice: 75,
    }, actorId)).rejects.toMatchObject({
      statusCode: 409,
      message: 'El servicio seleccionado está inactivo',
    });
    expect(create).not.toHaveBeenCalled();
  });

  it.each([-0.01, Number.NaN])('rejects invalid prices (%s)', async (basePrice) => {
    await expect(service.execute({
      procedureTypeId: type.id,
      name: 'Consulta',
      basePrice,
    }, actorId)).rejects.toMatchObject({ statusCode: 400 });
    expect(findProcedureType).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('rejects a name already registered for the selected type', async () => {
    findByNameInType.mockResolvedValue({ id: 'existing', name: 'Ecografía Abdominal' });

    await expect(service.execute({
      procedureTypeId: type.id,
      name: 'ecografía abdominal',
      basePrice: 0,
    }, actorId)).rejects.toMatchObject({ statusCode: 409 });
    expect(create).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('rejects inactive types and unavailable supplies', async () => {
    findProcedureType.mockResolvedValue({ ...type, isActive: false });
    await expect(service.execute({
      procedureTypeId: type.id,
      name: 'Consulta',
      basePrice: 0,
    }, actorId)).rejects.toMatchObject({ statusCode: 409 });

    findProcedureType.mockResolvedValue(type);
    findActiveProducts.mockResolvedValue([]);
    await expect(service.execute({
      procedureTypeId: type.id,
      name: 'Consulta',
      basePrice: 0,
      supplies: [{ productId: 'product-1', quantity: 1 }],
    }, actorId)).rejects.toMatchObject({ statusCode: 400 });
    expect(create).not.toHaveBeenCalled();
  });
});
