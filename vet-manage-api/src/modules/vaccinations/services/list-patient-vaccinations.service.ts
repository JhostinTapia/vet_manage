import { Injectable } from '@nestjs/common';
import { FindPatientSummaryService } from '../../pets/services/patients/find-patient-summary.service.js';
import { VaccinationRepository } from '../repositories/vaccination.repository.js';
import { toVaccinationItem, type VaccinationItem } from './vaccination-response.js';
import { fail, VACCINATION_MESSAGES } from './vaccination-rules.js';

// Lista básica de vacunaciones de un paciente (HU-21, Esc. 1). Los filtros de consulta son de HU-23.
@Injectable()
export class ListPatientVaccinationsService {
  constructor(
    private readonly vaccinations: VaccinationRepository,
    private readonly patients: FindPatientSummaryService,
  ) {}

  async list(patientId: string): Promise<VaccinationItem[]> {
    const patient = await this.patients.findById(patientId);
    if (!patient) throw fail(VACCINATION_MESSAGES.patientNotFound, 404, [], 'VACCINATION_PATIENT_NOT_FOUND');
    return (await this.vaccinations.listByPatient(patientId)).map(toVaccinationItem);
  }
}
