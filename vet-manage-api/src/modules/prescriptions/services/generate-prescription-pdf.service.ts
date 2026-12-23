import { Injectable, Logger } from '@nestjs/common';
import { readFile } from 'node:fs/promises';
import { ApiException } from '../../../common/errors/api-exception.js';
import { PrescriptionRepository, type AppointmentPrescriptionPdf } from '../repositories/prescription.repository.js';
import { appointmentNotFound, assertAppointmentId } from './appointment-id.js';
import { renderPrescriptionPdf, type PrescriptionPdfData } from './prescription-pdf.js';
import {
  clinicDateTime,
  DOSE_UNIT_LABELS,
  PRESCRIPTION_MESSAGES,
  ROUTE_LABELS,
  type AdministrationRoute,
  type DoseUnit,
} from './prescription-rules.js';

// Logo de VetManage; nest-cli.json lo copia a dist junto con el módulo.
const LOGO_URL = new URL('../assets/vetmanage-logo.jpeg', import.meta.url);

const GENDER_LABELS: Record<string, string> = { MALE: 'Macho', FEMALE: 'Hembra' };

type PdfPrescription = NonNullable<AppointmentPrescriptionPdf['prescription']>;

const fullName = (person: { firstName: string; lastName: string } | null | undefined) =>
  [person?.firstName, person?.lastName].filter(Boolean).join(' ').trim();

const formatAmount = (value: { toString(): string }) =>
  Number(value.toString()).toLocaleString('es-EC', { maximumFractionDigits: 2 });

// Fecha de la clínica (America/Guayaquil) como [año, mes, día].
function clinicDateParts(date: Date) {
  const [day, month, year] = clinicDateTime(date).split(' ')[0].split('-').map(Number);
  return { year, month, day };
}

export function ageLabel(birthDate: Date, at: Date) {
  const today = clinicDateParts(at);
  let months =
    (today.year - birthDate.getUTCFullYear()) * 12 + (today.month - (birthDate.getUTCMonth() + 1));
  if (today.day < birthDate.getUTCDate()) months -= 1;
  if (months < 0) return '—';
  const years = Math.floor(months / 12);
  if (years >= 1) return years === 1 ? '1 año' : `${years} años`;
  if (months >= 1) return months === 1 ? '1 mes' : `${months} meses`;
  return 'Menos de 1 mes';
}

// Una receta se imprime solo si tiene medicamentos con todas sus instrucciones (HU-36, Esc. 2).
export function isPrintable(prescription: PdfPrescription | null): prescription is PdfPrescription {
  if (!prescription || prescription.items.length === 0) return false;
  return prescription.items.every(
    (item) =>
      item.medicationName.trim() &&
      item.presentation.trim() &&
      Number(item.doseAmount.toString()) > 0 &&
      item.doseUnit &&
      item.route &&
      item.frequency.trim() &&
      item.duration.trim(),
  );
}

export function fileNameFor(patientCode: string, issuedAt: Date) {
  const { year, month, day } = clinicDateParts(issuedAt);
  const pad = (value: number) => String(value).padStart(2, '0');
  return `receta-${patientCode}-${year}${pad(month)}${pad(day)}.pdf`;
}

@Injectable()
export class GeneratePrescriptionPdfService {
  private readonly logger = new Logger(GeneratePrescriptionPdfService.name);
  private logo: Promise<Buffer | null> | null = null;

  constructor(private readonly repository: PrescriptionRepository) {}

  async generate(appointmentId: string, now = new Date()) {
    assertAppointmentId(appointmentId);
    const appointment = await this.repository.findForPdf(appointmentId);
    if (!appointment) throw appointmentNotFound();

    const prescription = appointment.prescription;
    if (!isPrintable(prescription)) {
      throw new ApiException(PRESCRIPTION_MESSAGES.pdfIncomplete, 422, ['items'], 'PRESCRIPTION_PDF_INCOMPLETE');
    }

    const content = await renderPrescriptionPdf(this.toPdfData(appointment, prescription, now), await this.loadLogo());
    return { fileName: fileNameFor(appointment.paciente.code, prescription.createdAt), content };
  }

  private toPdfData(appointment: AppointmentPrescriptionPdf, prescription: PdfPrescription, now: Date): PrescriptionPdfData {
    const patient = appointment.paciente;
    const person = patient.client.person;
    const branch = appointment.sala?.sucursal;
    const phone = [person?.phoneCountryCode, person?.phone].filter(Boolean).join(' ');

    return {
      appointmentNumber: appointment.numero,
      branch: branch ? { name: branch.nombre, address: branch.direccion } : null,
      issuedAtLabel: clinicDateTime(prescription.createdAt),
      generatedAtLabel: clinicDateTime(now),
      veterinarian: fullName(prescription.createdBy?.person) || '—',
      patient: {
        name: patient.name,
        code: patient.code,
        species: patient.species.name,
        breed: patient.breed.name,
        gender: GENDER_LABELS[patient.gender] ?? patient.gender,
        age: ageLabel(patient.birthDate, prescription.createdAt),
        weight: `${formatAmount(patient.weightKg)} kg`,
      },
      owner: {
        name: fullName(person) || '—',
        identification: person?.identification || '—',
        phone: phone || '—',
        address: person?.address || '—',
      },
      items: prescription.items.map((item) => ({
        medicationName: item.medicationName,
        concentration: item.concentration,
        presentation: item.presentation,
        dose: `${formatAmount(item.doseAmount)} ${DOSE_UNIT_LABELS[item.doseUnit as DoseUnit] ?? item.doseUnit}`,
        route: ROUTE_LABELS[item.route as AdministrationRoute] ?? item.route,
        frequency: item.frequency,
        duration: item.duration,
      })),
      generalIndications: prescription.generalIndications,
      observations: prescription.observations,
    };
  }

  private loadLogo() {
    this.logo ??= readFile(LOGO_URL).catch((error: unknown) => {
      this.logger.warn(`No se encontró el logo de VetManage para la receta: ${String(error)}`);
      return null;
    });
    return this.logo;
  }
}
