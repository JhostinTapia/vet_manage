import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Req } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../../identity/types/authenticated-request.js';
import { RegisterClinicalAttentionDto } from '../dtos/register-clinical-attention.dto.js';
import { CLINICAL_ATTENTION_MESSAGES } from '../clinical-attention.messages.js';
import { ClinicalAttentionService } from '../services/clinical-attention.service.js';

@Controller('scheduling/appointments/:id/clinical-attention')
export class ClinicalAttentionController {
  constructor(private readonly clinicalAttention: ClinicalAttentionService) {}

  @Get('context')
  @RequirePermissions('consultations:create')
  async context(@Param('id') id: string) {
    return success(await this.clinicalAttention.getContext(id), 'Contexto de atención clínica');
  }

  @Post('start')
  @RequirePermissions('consultations:create')
  async start(@Param('id') id: string, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    return success(await this.clinicalAttention.start(id, request.user.id), 'Atención clínica iniciada');
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('consultations:create')
  async register(
    @Param('id') id: string,
    @Body() dto: RegisterClinicalAttentionDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    return success(
      await this.clinicalAttention.register(id, dto, request.user.id),
      CLINICAL_ATTENTION_MESSAGES.registered,
      HttpStatus.CREATED,
    );
  }
}
