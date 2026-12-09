import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ClinicServiceRepository } from '../repositories/clinic-service.repository.js';
import { CLINIC_SERVICE_MESSAGES } from './clinic-service-input.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Inactivar un servicio impide reservarlo en todas las sucursales; reactivarlo lo vuelve a ofrecer
// con las mismas tarifas. Las citas registradas y las tarifas se conservan en ambos casos.
@Injectable()
export class ChangeClinicServiceStatusService {
  constructor(private readonly repository: ClinicServiceRepository) {}

  inactivate(id: string) {
    return this.change(id, false);
  }

  reactivate(id: string) {
    return this.change(id, true);
  }

  private async change(id: string, estado: boolean) {
    if (!UUID_PATTERN.test(id)) throw this.notFound();

    const changed = await this.repository.setStatus(id, estado);
    if (changed === 0) {
      // No cambió: el servicio no existe o ya estaba en ese estado (por ejemplo, otra persona lo cambió antes).
      const current = await this.repository.findById(id);
      if (!current) throw this.notFound();
      throw new ApiException(
        estado ? CLINIC_SERVICE_MESSAGES.alreadyActive : CLINIC_SERVICE_MESSAGES.alreadyInactive,
        409,
        [],
        'CLINIC_SERVICE_STATUS_UNCHANGED',
      );
    }

    const service = await this.repository.findById(id);
    if (!service) throw this.notFound();
    return service;
  }

  private notFound() {
    return new ApiException(CLINIC_SERVICE_MESSAGES.notFound, 404, [], 'CLINIC_SERVICE_NOT_FOUND');
  }
}
