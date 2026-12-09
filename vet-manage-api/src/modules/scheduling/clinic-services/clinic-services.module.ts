import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../infrastructure/database/prisma/prisma.module.js';
import { IdentityModule } from '../../identity/identity.module.js';
import { ClinicServiceRepository } from './repositories/clinic-service.repository.js';
import { ClinicServicesController } from './routes/clinic-services.controller.js';
import { ChangeClinicServiceStatusService } from './services/change-clinic-service-status.service.js';
import { ListClinicServicesService } from './services/list-clinic-services.service.js';
import { ModifyClinicServiceService } from './services/modify-clinic-service.service.js';
import { RegisterClinicServiceService } from './services/register-clinic-service.service.js';

// Catálogo de servicios de atención
@Module({
  imports: [PrismaModule, IdentityModule],
  controllers: [ClinicServicesController],
  providers: [
    ClinicServiceRepository,
    ChangeClinicServiceStatusService,
    ListClinicServicesService,
    ModifyClinicServiceService,
    RegisterClinicServiceService,
  ],
})
export class ClinicServicesModule {}
