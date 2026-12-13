import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js';
import { AUDIT_ACTIONS, AUDIT_MODULES } from '../../../audit/audit.catalog.js';
import { AuditService } from '../../../audit/services/audit.service.js';
import { ClientsService } from '../../../clients/services/clients.service.js';
import type { RegisterPatientDto } from '../../dtos/patients/register-patient.dto.js';
import { BreedRepository } from '../../repositories/breed.repository.js';
import { PatientRepository, type CreatedPatient, type NewPatient } from '../../repositories/patient.repository.js';
import { SpeciesRepository } from '../../repositories/species.repository.js';
import { formatBirthDate } from './birth-date.js';
import {
  checkBirthDate,
  checkColor,
  checkGender,
  checkMeasures,
  checkName,
  checkReproductiveStatus,
  fail,
  isBlank,
  PATIENT_MESSAGES,
  text,
  UUID_PATTERN,
} from './patient-rules.js';

// Los mensajes viven en patient-rules.ts; se reexportan para no romper los imports existentes.
export { PATIENT_MESSAGES };

const REQUIRED = ['name', 'speciesId', 'breedId', 'gender', 'birthDate', 'weightKg', 'heightCm', 'reproductiveStatus'] as const;

export type RegisteredPatient = {
  id: string;
  code: string;
  name: string;
  gender: string;
  birthDate: string;
  weightKg: number;
  heightCm: number;
  reproductiveStatus: string;
  color: string | null;
  status: string;
  clientId: string;
  species: { id: string; name: string };
  breed: { id: string; name: string };
  createdAt: string;
};

@Injectable()
export class RegisterPatientService {
  constructor(
    private readonly patientRepository: PatientRepository,
    private readonly speciesRepository: SpeciesRepository,
    private readonly breedRepository: BreedRepository,
    private readonly clientsService: ClientsService,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async execute(dto: RegisterPatientDto, actorId: string): Promise<RegisteredPatient> {
    const data = this.validate(dto);

    // El dueño se valida con el servicio de clientes, no con su tabla.
    const client = await this.clientsService.findById(data.clientId);
    if (!client) throw fail(PATIENT_MESSAGES.clientRequired, 404, ['clientId'], 'PATIENT_CLIENT_NOT_FOUND');
    // HU-03: un cliente dado de baja se identifica como desactivado; uno inactivo mantiene el mensaje de HU-07.
    if (client.status === 'DEACTIVATED') throw fail(PATIENT_MESSAGES.clientDeactivated, 409, ['clientId'], 'PATIENT_CLIENT_DEACTIVATED');
    if (client.status !== 'ACTIVE') throw fail(PATIENT_MESSAGES.clientUnavailable, 409, ['clientId'], 'PATIENT_CLIENT_UNAVAILABLE');

    const species = await this.speciesRepository.findById(data.speciesId);
    if (!species) throw fail(PATIENT_MESSAGES.speciesNotFound, 404, ['speciesId'], 'PATIENT_SPECIES_NOT_FOUND');
    if (!species.isActive) throw fail(PATIENT_MESSAGES.speciesInactive, 409, ['speciesId'], 'PATIENT_SPECIES_INACTIVE');

    const breed = await this.breedRepository.findById(data.breedId);
    if (!breed) throw fail(PATIENT_MESSAGES.breedNotFound, 404, ['breedId'], 'PATIENT_BREED_NOT_FOUND');
    if (breed.speciesId !== species.id) throw fail(PATIENT_MESSAGES.breedMismatch, 400, ['breedId'], 'PATIENT_BREED_MISMATCH');
    if (!breed.isActive) throw fail(PATIENT_MESSAGES.breedInactive, 409, ['breedId'], 'PATIENT_BREED_INACTIVE');

    const created = await this.prisma.$transaction(async (tx) => {
      const patient = await this.patientRepository.create(data, tx);
      await this.audit.record(tx, {
        actorId,
        action: AUDIT_ACTIONS.register,
        module: AUDIT_MODULES.patients,
        affectedRecord: `${patient.name} (${patient.code})`,
      });
      return patient;
    });

    return this.toResponse(created);
  }

  // Valida en el orden de los criterios de aceptación; dto.code se ignora a propósito.
  private validate(dto: RegisterPatientDto): NewPatient {
    if (isBlank(dto.clientId)) throw fail(PATIENT_MESSAGES.clientRequired, 400, ['clientId'], 'PATIENT_CLIENT_REQUIRED');

    const missing = REQUIRED.filter((field) => isBlank(dto[field]));
    if (missing.length > 0) throw fail(PATIENT_MESSAGES.missing, 400, [...missing], 'PATIENT_MISSING_FIELDS');

    const invalidIds = (['clientId', 'speciesId', 'breedId'] as const).filter((field) => !UUID_PATTERN.test(text(dto[field])));
    if (invalidIds.length > 0) throw fail(PATIENT_MESSAGES.invalidId, 400, invalidIds, 'PATIENT_INVALID_ID');

    const name = checkName(dto.name);
    const gender = checkGender(dto.gender);
    const reproductiveStatus = checkReproductiveStatus(dto.reproductiveStatus);
    const birthDate = checkBirthDate(dto.birthDate);
    const { weightKg, heightCm } = checkMeasures({ weightKg: dto.weightKg, heightCm: dto.heightCm }) as { weightKg: number; heightCm: number };
    const color = checkColor(dto.color);

    return {
      name,
      gender,
      birthDate,
      weightKg,
      heightCm,
      reproductiveStatus,
      color,
      clientId: text(dto.clientId),
      speciesId: text(dto.speciesId),
      breedId: text(dto.breedId),
    };
  }

  private toResponse(patient: CreatedPatient): RegisteredPatient {
    return {
      id: patient.id,
      code: patient.code,
      name: patient.name,
      gender: patient.gender,
      birthDate: formatBirthDate(patient.birthDate),
      weightKg: Number(patient.weightKg),
      heightCm: Number(patient.heightCm),
      reproductiveStatus: patient.reproductiveStatus,
      color: patient.color,
      status: patient.status,
      clientId: patient.clientId,
      species: patient.species,
      breed: patient.breed,
      createdAt: patient.createdAt.toISOString(),
    };
  }
}
