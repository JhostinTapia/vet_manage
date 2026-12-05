import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../infrastructure/database/prisma/prisma.module.js';
import { IdentityModule } from '../../identity/identity.module.js';
import { ClinicServiceRepository } from './repositories/clinic-service.repository.js';
import { ClinicServicesController } from './routes/clinic-services.controller.js';
import { ListClinicServicesService } from './services/list-clinic-services.service.js';
import { RegisterClinicServiceService } from './services/register-clinic-service.service.js';

// Catálogo de servicios de atención
@Module({
  imports: [PrismaModule, IdentityModule],
  controllers: [ClinicServicesController],
  providers: [ClinicServiceRepository, ListClinicServicesService, RegisterClinicServiceService],
})
export class ClinicServicesModule {}
