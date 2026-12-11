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

  inactivate(id: string, expectedState?: boolean) {
    return this.change(id, false, expectedState);
  }

  reactivate(id: string, expectedState?: boolean) {
    return this.change(id, true, expectedState);
  }

  private async change(id: string, estado: boolean, expectedState?: boolean) {
    if (!UUID_PATTERN.test(id)) throw this.notFound();

    const before = await this.repository.findById(id);
    if (!before) throw this.notFound();
    if (expectedState !== undefined && before.estado !== expectedState) throw this.conflict();
    if (before.estado === estado) {
      throw new ApiException(
        estado ? CLINIC_SERVICE_MESSAGES.alreadyActive : CLINIC_SERVICE_MESSAGES.alreadyInactive,
        estado ? 409 : 422,
        [],
        'CLINIC_SERVICE_STATUS_UNCHANGED',
      );
    }
    if ((await this.repository.setStatus(id, estado)) === 0) throw this.conflict();

    const service = await this.repository.findById(id);
    if (!service) throw this.notFound();
    return service;
  }

  private conflict() {
    return new ApiException(CLINIC_SERVICE_MESSAGES.concurrentStatusChange, 409, [], 'CLINIC_SERVICE_STATUS_CONFLICT');
  }

  private notFound() {
    return new ApiException(CLINIC_SERVICE_MESSAGES.notFound, 404, [], 'CLINIC_SERVICE_NOT_FOUND');
  }
}
