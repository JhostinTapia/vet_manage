import { Body, Controller, Get, Param, Put, Req, StreamableFile } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { SavePrescriptionDto } from '../dtos/save-prescription.dto.js';
import { GeneratePrescriptionPdfService } from '../services/generate-prescription-pdf.service.js';
import { GetAppointmentPrescriptionService } from '../services/get-appointment-prescription.service.js';
import { PRESCRIPTION_MESSAGES } from '../services/prescription-rules.js';
import { SaveAppointmentPrescriptionService } from '../services/save-appointment-prescription.service.js';

// Receta médica de la atención clínica de una cita (HU-34) y su PDF (HU-36).
@Controller('scheduling/appointments/:id/prescription')
export class PrescriptionsController {
  constructor(
    private readonly getPrescription: GetAppointmentPrescriptionService,
    private readonly savePrescription: SaveAppointmentPrescriptionService,
    private readonly generatePdf: GeneratePrescriptionPdfService,
  ) {}

  @Get()
  @RequirePermissions('prescriptions:read')
  async get(@Param('id') id: string) {
    return success(await this.getPrescription.get(id), PRESCRIPTION_MESSAGES.found);
  }

  @Put()
  @RequirePermissions('prescriptions:manage')
  async save(@Param('id') id: string, @Body() dto: SavePrescriptionDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    return success(await this.savePrescription.save(id, dto, request.user.id), PRESCRIPTION_MESSAGES.saved);
  }

  @Get('pdf')
  @RequirePermissions('prescriptions:export')
  async pdf(@Param('id') id: string) {
    const { fileName, content } = await this.generatePdf.generate(id);
    return new StreamableFile(content, {
      type: 'application/pdf',
      disposition: `attachment; filename="${fileName}"`,
      length: content.length,
    });
  }
}
