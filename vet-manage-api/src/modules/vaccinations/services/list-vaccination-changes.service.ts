import { Injectable } from '@nestjs/common';
import { VaccinationRepository } from '../repositories/vaccination.repository.js';
import { toVaccinationChangeItem, type VaccinationChangeItem } from './vaccination-change-response.js';
import { fail, VACCINATION_MESSAGES } from './vaccination-rules.js';

// Historial de cambios de una vacunación en orden cronológico (HU-22).
@Injectable()
export class ListVaccinationChangesService {
  constructor(private readonly vaccinations: VaccinationRepository) {}

  async list(patientId: string, vaccinationId: string): Promise<VaccinationChangeItem[]> {
    const vaccination = await this.vaccinations.findByIdAndPatient(vaccinationId, patientId);
    if (!vaccination) throw fail(VACCINATION_MESSAGES.vaccinationNotFound, 404, [], 'VACCINATION_NOT_FOUND');

    return (await this.vaccinations.listChanges(vaccinationId)).map(toVaccinationChangeItem);
  }
}
