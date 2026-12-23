import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { ClientsModule } from '../clients/clients.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { BreedController } from './routes/breed.controller.js';
import { ClinicalHistoryController } from './routes/clinical-history.controller.js';
import { PatientsController } from './routes/patients.controller.js';
import { SpeciesController } from './routes/species.controller.js';
import { BreedRepository } from './repositories/breed.repository.js';
import { PatientRepository } from './repositories/patient.repository.js';
import { SpeciesRepository } from './repositories/species.repository.js';
import { ChangeBreedStatusService } from './services/breeds/change-breed-status.service.js';
import { FindBreedsService } from './services/breeds/find-breeds.service.js';
import { ListActiveBreedsService } from './services/breeds/list-active-breeds.service.js';
import { RegisterBreedService } from './services/breeds/register-breed.service.js';
import { UpdateBreedService } from './services/breeds/update-breed.service.js';
import { ActivatePatientService } from './services/patients/activate-patient.service.js';
import { ClinicalHistoryService } from './services/clinical-history/clinical-history.service.js';
import { ChangePatientStatusService } from './services/patients/change-patient-status.service.js';
import { DeactivatePatientService } from './services/patients/deactivate-patient.service.js';
import { FindPatientService } from './services/patients/find-patient.service.js';
import { FindPatientSummaryService } from './services/patients/find-patient-summary.service.js';
import { RegisterPatientService } from './services/patients/register-patient.service.js';
import { SearchPatientsService } from './services/patients/search-patients.service.js';
import { UpdatePatientService } from './services/patients/update-patient.service.js';
import { ChangeSpeciesStatusService } from './services/species/change-species-status.service.js';
import { ListActiveSpeciesService } from './services/species/list-active-species.service.js';
import { RegisterSpeciesService } from './services/species/register-species.service.js';
import { UpdateSpeciesService } from './services/species/update-species.service.js';

@Module({
  imports: [PrismaModule, AuditModule, IdentityModule, ClientsModule],
  controllers: [SpeciesController, BreedController, PatientsController, ClinicalHistoryController],
  providers: [
    SpeciesRepository,
    BreedRepository,
    PatientRepository,
    RegisterSpeciesService,
    ListActiveSpeciesService,
    UpdateSpeciesService,
    ChangeSpeciesStatusService,
    RegisterBreedService,
    ListActiveBreedsService,
    FindBreedsService,
    UpdateBreedService,
    ChangeBreedStatusService,
    ClinicalHistoryService,
    RegisterPatientService,
    SearchPatientsService,
    ActivatePatientService,
    DeactivatePatientService,
    UpdatePatientService,
    ChangePatientStatusService,
    FindPatientService,
    FindPatientSummaryService,
  ],
  exports: [
    SpeciesRepository,
    BreedRepository,
    RegisterSpeciesService,
    ListActiveSpeciesService,
    RegisterBreedService,
    // Lo usa el módulo de vacunaciones (HU-21) para no leer la tabla de pacientes.
    FindPatientSummaryService,
  ],
})
export class PetsModule {}
