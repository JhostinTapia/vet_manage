import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { CLINIC_SERVICE_MESSAGES as M } from './clinic-service-input.js';
import { ModifyClinicServiceService } from './modify-clinic-service.service.js';

const ID = '11111111-1111-4111-8111-111111111111';
const vacunacion = {
  id: ID,
  nombre: 'Vacunación',
  descripcion: 'Aplicación de vacunas',
  duracionMaximaMin: 30,
  estado: true,
  creadoEn: new Date('2026-11-01T00:00:00.000Z'),
};

function build(current: typeof vacunacion | null = vacunacion, duplicate: { id: string } | null = null) {
  const db = { tx: true };
  const repository = {
    transaction: vi.fn(async (operation: (tx: object) => Promise<unknown>) => operation(db)),
    lockName: vi.fn(async () => undefined),
    findById: vi.fn(async () => current),
    findByName: vi.fn(async () => duplicate),
    update: vi.fn(async (_id: string, data: object) => ({ ...vacunacion, ...data })),
  };
  return { service: new ModifyClinicServiceService(repository as never), repository, db };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

const nuevaDescripcion = 'Aplicación de vacunas según el calendario de vacunación del paciente';

describe('ModifyClinicServiceService', () => {
  it('Corregir la descripción de un servicio: solo actualiza el servicio', async () => {
    const { service, repository, db } = build();

    await expect(service.modify(ID, { nombre: 'Vacunación', descripcion: nuevaDescripcion, duracionMaximaMin: 30 }))
      .resolves.toMatchObject({ nombre: 'Vacunación', descripcion: nuevaDescripcion });
    expect(repository.update).toHaveBeenCalledWith(
      ID,
      { nombre: 'Vacunación', descripcion: nuevaDescripcion, duracionMaximaMin: 30 },
      db,
    );
  });

  it('busca nombres repetidos excluyendo el propio servicio, así puede cambiar solo mayúsculas', async () => {
    const { service, repository, db } = build();

    await service.modify(ID, { nombre: 'VACUNACIÓN', descripcion: 'Aplicación de vacunas', duracionMaximaMin: 30 });
    expect(repository.findByName).toHaveBeenCalledWith('VACUNACIÓN', db, ID);
    expect(repository.update).toHaveBeenCalled();
  });

  it('Intentar cambiar el nombre por uno existente: "Consulta General"', async () => {
    const { service, repository } = build(
      { ...vacunacion, nombre: 'Consulta de especialidad' },
      { id: 'consulta-general' },
    );

    const error = await rejection(service.modify(ID, { nombre: 'Consulta General', descripcion: 'Aplicación de vacunas' }));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.duplicated);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('el índice único de la base también se informa como nombre repetido', async () => {
    const { service, repository } = build();
    repository.update.mockRejectedValue(Object.assign(new Error('Unique constraint'), { code: 'P2002' }));

    expect((await rejection(service.modify(ID, { nombre: 'Otro', descripcion: 'x' }))).message).toBe(M.duplicated);
  });

  it('Intentar dejar el servicio sin nombre o sin descripción: conserva los datos', async () => {
    const { service, repository } = build();

    const error = await rejection(service.modify(ID, { nombre: '  ', descripcion: '' }));
    expect(error.statusCode).toBe(400);
    expect(error.errors).toEqual([M.nombreRequired, M.descripcionRequired]);
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it('rechaza guardar sin cambios', async () => {
    const { service, repository } = build();

    const error = await rejection(service.modify(ID, { nombre: 'Vacunación', descripcion: 'Aplicación de vacunas', duracionMaximaMin: 30 }));
    expect(error.message).toBe(M.noChanges);
    expect(repository.update).not.toHaveBeenCalled();
  });

  it('devuelve 404 si el servicio no existe o el id no es válido', async () => {
    const { service } = build(null);

    expect((await rejection(service.modify(ID, { nombre: 'X', descripcion: 'Y' }))).statusCode).toBe(404);
    expect((await rejection(service.get('abc'))).message).toBe(M.notFound);
    expect((await rejection(service.get(ID))).statusCode).toBe(404);
  });

  it('consulta los datos actuales del servicio', async () => {
    const { service } = build();
    await expect(service.get(ID)).resolves.toEqual(vacunacion);
  });
});
