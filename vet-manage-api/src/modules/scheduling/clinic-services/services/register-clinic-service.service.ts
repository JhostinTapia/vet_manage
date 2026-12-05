import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ClinicServiceRepository } from '../repositories/clinic-service.repository.js';
import { CLINIC_SERVICE_MESSAGES, type ClinicServiceInput, validateClinicServiceInput } from './clinic-service-input.js';

@Injectable()
export class RegisterClinicServiceService {
  constructor(private readonly repository: ClinicServiceRepository) {}

  async register(input: ClinicServiceInput) {
    const validation = validateClinicServiceInput(input);
    if (!validation.valid) {
      const messages = Object.values(validation.errors);
      throw new ApiException(messages[0] ?? CLINIC_SERVICE_MESSAGES.invalid, 400, messages, 'CLINIC_SERVICE_INVALID');
    }

    const data = validation.value;
    try {
      return await this.repository.transaction(async (db) => {
        await this.repository.lockName(data.nombre, db);
        if (await this.repository.findByName(data.nombre, db)) throw this.duplicated();
        return this.repository.create(data, db);
      });
    } catch (error) {
      // El índice único de la base también rechaza un nombre repetido exacto.
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw this.duplicated();
      }
      throw error;
    }
  }

  private duplicated() {
    return new ApiException(CLINIC_SERVICE_MESSAGES.duplicated, 409, [CLINIC_SERVICE_MESSAGES.duplicated], 'CLINIC_SERVICE_DUPLICATED');
  }
}
