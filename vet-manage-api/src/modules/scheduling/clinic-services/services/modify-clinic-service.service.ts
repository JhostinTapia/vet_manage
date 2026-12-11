import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ClinicServiceRepository } from '../repositories/clinic-service.repository.js';
import { CLINIC_SERVICE_MESSAGES, type ClinicServiceInput, validateClinicServiceInput } from './clinic-service-input.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class ModifyClinicServiceService {
  constructor(private readonly repository: ClinicServiceRepository) {}

  // Datos actuales del servicio para el formulario de modificación.
  async get(id: string) {
    if (!UUID_PATTERN.test(id)) throw this.notFound();
    const service = await this.repository.findById(id);
    if (!service) throw this.notFound();
    return service;
  }

  // Cambia el nombre, la descripción o la duración máxima. Las citas registradas conservan sus datos
  // y las tarifas del servicio se mantienen, porque están en otras tablas.
  async modify(id: string, input: ClinicServiceInput) {
    if (!UUID_PATTERN.test(id)) throw this.notFound();

    const validation = validateClinicServiceInput(input);
    if (!validation.valid) {
      const messages = Object.values(validation.errors);
      throw new ApiException(messages[0] ?? CLINIC_SERVICE_MESSAGES.invalid, 400, messages, 'CLINIC_SERVICE_INVALID');
    }
    const data = validation.value;

    try {
      return await this.repository.transaction(async (db) => {
        await this.repository.lockName(data.nombre, db);

        const current = await this.repository.findById(id, db);
        if (!current) throw this.notFound();

        const unchanged =
          current.nombre === data.nombre &&
          current.descripcion === data.descripcion &&
          current.duracionMaximaMin === data.duracionMaximaMin;
        if (unchanged) {
          throw new ApiException(CLINIC_SERVICE_MESSAGES.noChanges, 400, [], 'CLINIC_SERVICE_NO_CHANGES');
        }

        if (await this.repository.findByName(data.nombre, db, id)) throw this.duplicated();
        return this.repository.update(id, data, db);
      });
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw this.duplicated();
      }
      throw error;
    }
  }

  private notFound() {
    return new ApiException(CLINIC_SERVICE_MESSAGES.notFound, 404, [], 'CLINIC_SERVICE_NOT_FOUND');
  }

  private duplicated() {
    return new ApiException(CLINIC_SERVICE_MESSAGES.duplicated, 409, [CLINIC_SERVICE_MESSAGES.duplicated], 'CLINIC_SERVICE_DUPLICATED');
  }
}
