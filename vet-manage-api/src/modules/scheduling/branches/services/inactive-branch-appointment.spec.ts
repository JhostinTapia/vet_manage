import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { RegisterAppointmentService } from '../../appointments/services/register-appointment.service.js';

describe('RegisterAppointmentService con sucursal inactiva', () => {
  it('rechaza por API la sucursal inactiva con el mensaje propuesto', async () => {
    const appointments = { register: vi.fn() };
    const branches = {
      findActiveBranchesWithRooms: vi.fn(async () => []),
      findActiveServices: vi.fn(async () => []),
    };
    const service = new RegisterAppointmentService(appointments as never, branches as never);

    const error = await service.register({
      sucursalId: 'inactive-branch',
      salaId: 'room-1',
      servicioId: 'service-1',
    } as never, 'user-1').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(422);
    expect((error as ApiException).message).toBe('La sucursal no está activa');
    expect(appointments.register).not.toHaveBeenCalled();
  });
});
