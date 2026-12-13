import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { JwtAuthGuard } from '../../identity/guards/jwt-auth.guard.js';
import { PermissionsGuard } from '../../identity/guards/permissions.guard.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { CorrectClinicalHistoryDto } from '../dtos/clinical-history/correct-clinical-history.dto.js';
import { RegisterClinicalHistoryDto } from '../dtos/clinical-history/register-clinical-history.dto.js';
import { CLINICAL_HISTORY_MESSAGES, ClinicalHistoryService } from '../services/clinical-history/clinical-history.service.js';

@Controller('pets/:patientId/clinical-history')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ClinicalHistoryController {
  constructor(private readonly clinicalHistoryService: ClinicalHistoryService) {}

  @Get()
  @RequirePermissions('medical-history:read')
  async getByPatient(@Param('patientId') patientId: string) {
    return success(await this.clinicalHistoryService.getByPatientId(patientId));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('medical-history:create')
  async register(
    @Param('patientId') patientId: string,
    @Body() dto: RegisterClinicalHistoryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    return success(
      await this.clinicalHistoryService.register(patientId, dto, request.user.id),
      CLINICAL_HISTORY_MESSAGES.registered,
      201,
    );
  }

  @Post('corrections')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('medical-history:create')
  async correct(
    @Param('patientId') patientId: string,
    @Body() dto: CorrectClinicalHistoryDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    return success(
      await this.clinicalHistoryService.correct(patientId, dto, request.user.id),
      CLINICAL_HISTORY_MESSAGES.corrected,
      201,
    );
  }
}
