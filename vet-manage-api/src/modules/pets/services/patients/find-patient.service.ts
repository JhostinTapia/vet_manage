import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import type { PatientSearchItem } from '../../dtos/patients/patient-search-response.dto.js';
import { PatientRepository } from '../../repositories/patient.repository.js';
import { toPatientItem } from './patient-response.js';

@Injectable()
export class FindPatientService {
  constructor(private readonly repository: PatientRepository) {}

  async findById(patientId: string): Promise<PatientSearchItem> {
    const patient = await this.repository.findRecordById(patientId);
    if (!patient) {
      throw ApiException.notFound('Paciente no encontrado');
    }
    return toPatientItem(patient);
  }
}
