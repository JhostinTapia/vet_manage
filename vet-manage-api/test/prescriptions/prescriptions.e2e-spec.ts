import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { GlobalExceptionFilter } from '../../src/common/errors/global-exception.filter.js';
import configuration from '../../src/config/configuration.js';
import { ROLES } from '../../src/config/roles.catalog.js';
import { PrismaService } from '../../src/infrastructure/database/prisma/prisma.service.js';
import { AuditService } from '../../src/modules/audit/services/audit.service.js';
import { AccessService } from '../../src/modules/identity/services/access.service.js';
import { TokenService } from '../../src/modules/identity/services/token.service.js';
import { PrescriptionsModule } from '../../src/modules/prescriptions/prescriptions.module.js';

const APPOINTMENT_ID = '123e4567-e89b-12d3-a456-426614174000';
const PATH = `/scheduling/appointments/${APPOINTMENT_ID}/prescription`;
const CREATED_AT = new Date('2026-12-17T15:00:00.000Z');

const permissionsOf = (role: string) => new Set<string>(ROLES.find((item) => item.name === role)?.permissions ?? []);

const medication = {
  medicationName: 'Amoxicilina',
  presentation: 'Tabletas',
  concentration: '250 mg',
  doseAmount: 1,
  doseUnit: 'TABLET',
  route: 'ORAL',
  frequency: 'Cada 12 horas',
  duration: '7 días',
};

const storedPrescription = (items = [medication]) => ({
  id: 'rx-1',
  generalIndications: 'Dar con comida',
  observations: null,
  createdAt: CREATED_AT,
  updatedAt: CREATED_AT,
  createdBy: { id: 'user-1', person: { firstName: 'Valeria', lastName: 'Vet' } },
  updatedBy: null,
  items: items.map((item, position) => ({
    ...item,
    id: `item-${position}`,
    position,
    doseAmount: { toString: () => String(item.doseAmount) },
  })),
});

const appointment = (overrides: Record<string, unknown> = {}) => ({
  id: APPOINTMENT_ID,
  estado: 'EN_CURSO',
  paciente: { id: 'patient-1', name: 'Luna', client: { id: 'client-1', person: { firstName: 'Ana', lastName: 'López' } } },
  clinicalAttention: null,
  prescription: null,
  ...overrides,
});

describe('Receta médica de la atención clínica (HU-34 y HU-36, e2e)', () => {
  let app: INestApplication;
  let permissions: Set<string>;
  const tx = {
    $queryRaw: vi.fn(async () => []),
    cita: { findUnique: vi.fn() },
    prescription: { create: vi.fn(async () => ({ id: 'rx-1' })), update: vi.fn(async () => ({ id: 'rx-1' })) },
    prescriptionItem: { deleteMany: vi.fn(async () => ({ count: 1 })) },
  };
  const prisma = {
    $transaction: vi.fn(async (run: (client: typeof tx) => unknown) => run(tx)),
    cita: { findUnique: vi.fn() },
  };
  const tokens = { verify: vi.fn(async () => 'user-1') };
  const access = {
    findActiveUser: vi.fn(async () => ({ id: 'user-1' })),
    getPermissionKeys: vi.fn(async () => permissions),
  };

  const get = () => request(app.getHttpServer()).get(PATH).set('Authorization', 'Bearer t');
  const put = (payload: unknown, path = PATH) =>
    request(app.getHttpServer()).put(path).set('Authorization', 'Bearer t').send(payload as object);

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.DATABASE_URL = process.env.DATABASE_URL || 'postgresql://user:pass@localhost:5432/vet_manage';
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'secret-for-testing-only-at-least-32-chars-long';
    const moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, load: [configuration] }), PrescriptionsModule],
    })
      .overrideProvider(PrismaService).useValue(prisma)
      .overrideProvider(AuditService).useValue({ record: vi.fn() })
      .overrideProvider(TokenService).useValue(tokens)
      .overrideProvider(AccessService).useValue(access)
      .compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));
    app.useGlobalFilters(new GlobalExceptionFilter());
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  beforeEach(() => {
    vi.clearAllMocks();
    permissions = permissionsOf('veterinarian');
    prisma.cita.findUnique.mockResolvedValue(appointment());
    tx.cita.findUnique.mockReset();
  });

  it('registra la receta de la atención en curso con fecha de emisión y veterinario (Esc. 1 y 2, 200)', async () => {
    tx.cita.findUnique
      .mockResolvedValueOnce(appointment())
      .mockResolvedValueOnce(appointment({ prescription: storedPrescription() }));

    const response = await put({ generalIndications: 'Dar con comida', items: [medication] }).expect(200);

    expect(response.body).toMatchObject({
      success: true,
      message: 'Receta médica guardada exitosamente',
      data: {
        editable: true,
        patient: { id: 'patient-1', name: 'Luna' },
        prescription: {
          issuedAtLabel: '17-12-2026 10:00',
          issuedBy: { id: 'user-1', name: 'Valeria Vet' },
          generalIndications: 'Dar con comida',
          items: [{ medicationName: 'Amoxicilina', doseAmount: 1, doseUnit: 'TABLET', route: 'ORAL' }],
        },
      },
    });
    expect(tx.$queryRaw).toHaveBeenCalledTimes(1);
    expect(tx.prescription.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        appointmentId: APPOINTMENT_ID,
        patientId: 'patient-1',
        createdByUserId: 'user-1',
        items: { create: [{ ...medication, position: 0 }] },
      }),
    });
  });

  it('actualiza la receta reemplazando el listado de medicamentos (Esc. 3, 5 y 6, 200)', async () => {
    const two = [medication, { ...medication, medicationName: 'Meloxicam' }];
    tx.cita.findUnique
      .mockResolvedValueOnce(appointment({ prescription: storedPrescription(two) }))
      .mockResolvedValueOnce(appointment({ prescription: storedPrescription([two[1]]) }));

    const response = await put({ items: [two[1]] }).expect(200);

    expect(tx.prescriptionItem.deleteMany).toHaveBeenCalledWith({ where: { prescriptionId: 'rx-1' } });
    expect(tx.prescription.update).toHaveBeenCalledWith({
      where: { id: 'rx-1' },
      data: expect.objectContaining({ updatedByUserId: 'user-1', items: { create: [{ ...two[1], position: 0 }] } }),
    });
    expect(response.body.data.prescription.items).toHaveLength(1);
  });

  it('bloquea la edición cuando la atención clínica ya fue finalizada (Esc. 4, 409)', async () => {
    tx.cita.findUnique.mockResolvedValueOnce(appointment({ estado: 'FINALIZADA', clinicalAttention: { id: 'att-1' } }));

    const response = await put({ items: [medication] }).expect(409);

    expect(response.body).toMatchObject({
      message: 'La receta no se puede modificar porque la atención clínica está finalizada',
      code: 'PRESCRIPTION_READ_ONLY',
    });
    expect(tx.prescription.create).not.toHaveBeenCalled();
    expect(tx.prescription.update).not.toHaveBeenCalled();
  });

  it('consulta la receta en solo lectura de una atención finalizada (Esc. 4, 200)', async () => {
    prisma.cita.findUnique.mockResolvedValue(
      appointment({ estado: 'FINALIZADA', clinicalAttention: { id: 'att-1' }, prescription: storedPrescription() }),
    );

    const response = await get().expect(200);

    expect(response.body.data).toMatchObject({
      editable: false,
      readOnlyReason: 'La receta no se puede modificar porque la atención clínica está finalizada',
      clinicalAttentionId: 'att-1',
      prescription: { id: 'rx-1' },
    });
  });

  it.each([
    [{ items: [] }, 'Agregue al menos un medicamento a la receta', ['items']],
    [{ items: [{ ...medication, doseAmount: 0 }] }, 'La dosis debe ser un número mayor a cero con máximo 2 decimales', ['items.0.doseAmount']],
    [{ items: [{ ...medication, route: '' }] }, 'Seleccione la vía de administración', ['items.0.route']],
    [{ items: [medication], observations: 'O'.repeat(101) }, 'Las observaciones deben tener máximo 100 caracteres', ['observations']],
  ])('rechaza datos inválidos con el mensaje de la HU %# (400)', async (payload, message, errors) => {
    const response = await put(payload).expect(400);

    expect(response.body).toMatchObject({ message, errors });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('no acepta que el cliente envíe el veterinario responsable (400)', async () => {
    await put({ items: [medication], createdByUserId: 'otro' }).expect(400);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('responde 404 cuando la cita no existe', async () => {
    prisma.cita.findUnique.mockResolvedValue(null);
    const response = await get().expect(404);
    expect(response.body.message).toBe('La cita no existe');
  });

  describe('PDF de la receta (HU-36)', () => {
    const pdfAppointment = (prescription: unknown) => ({
      ...appointment({ estado: 'FINALIZADA', prescription }),
      numero: 128,
      sala: { sucursal: { nombre: 'Sucursal Centro', direccion: 'Av. Universitaria' } },
      paciente: {
        id: 'patient-1',
        code: 'PAC-000001',
        name: 'Luna',
        gender: 'FEMALE',
        birthDate: new Date('2024-01-15T00:00:00.000Z'),
        weightKg: { toString: () => '4.2' },
        species: { name: 'Felino' },
        breed: { name: 'Mestizo' },
        client: {
          id: 'client-1',
          person: {
            identification: '1710034065',
            firstName: 'Ana',
            lastName: 'López',
            phoneCountryCode: '+593',
            phone: '0991234567',
            address: 'Calle Sucre',
          },
        },
      },
    });

    const getPdf = () =>
      request(app.getHttpServer())
        .get(`${PATH}/pdf`)
        .set('Authorization', 'Bearer t')
        .buffer(true)
        .parse((res, done) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => done(null, Buffer.concat(chunks)));
        });

    it('descarga el PDF de una receta válida (Esc. 1, 200)', async () => {
      prisma.cita.findUnique.mockResolvedValue(pdfAppointment(storedPrescription()));

      const response = await getPdf().expect(200);

      expect(response.headers['content-type']).toBe('application/pdf');
      expect(response.headers['content-disposition']).toBe('attachment; filename="receta-PAC-000001-20261217.pdf"');
      expect((response.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
    });

    it('bloquea la generación de una receta sin medicamentos (Esc. 2, 422)', async () => {
      prisma.cita.findUnique.mockResolvedValue(pdfAppointment(storedPrescription([])));

      const response = await getPdf().expect(422);

      expect(JSON.parse((response.body as Buffer).toString())).toMatchObject({
        message: 'La receta debe tener al menos un medicamento y sus instrucciones completas para generar el PDF',
        code: 'PRESCRIPTION_PDF_INCOMPLETE',
      });
    });

    it('niega el PDF a un rol sin prescriptions:export (403)', async () => {
      permissions = new Set([...permissionsOf('veterinarian')].filter((key) => key !== 'prescriptions:export'));
      await getPdf().expect(403);
      expect(prisma.cita.findUnique).not.toHaveBeenCalled();
    });
  });

  it('niega la gestión de recetas a un rol sin permiso (403)', async () => {
    permissions = permissionsOf('receptionist');
    await put({ items: [medication] }).expect(403);
    await get().expect(403);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });
});
