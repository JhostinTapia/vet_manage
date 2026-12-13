import type { DoseUnit, VaccinationStatus } from '../../../generated/prisma/client.js';
import type { VaccinationRecord } from '../repositories/vaccination.repository.js';
import { formatDate, formatDose } from './vaccination-rules.js';

export type VaccinationItem = {
  id: string;
  vaccineId: string | null;
  vaccineName: string;
  laboratory: string;
  lot: string;
  dose: string;
  doseAmount: number;
  doseUnit: DoseUnit;
  applicationDate: string;
  nextDoseDate: string | null;
  observations: string | null;
  status: VaccinationStatus;
  voidReason: string | null;
  voidedAt: string | null;
  voidedBy: { id: string; fullName: string } | null;
  appliedBy: { id: string; fullName: string };
  registeredAt: string;
};

export function toVaccinationItem(record: VaccinationRecord): VaccinationItem {
  const doseAmount = Number(record.doseAmount);
  return {
    id: record.id,
    vaccineId: record.vaccineId,
    vaccineName: record.vaccineName,
    laboratory: record.laboratory,
    lot: record.lot,
    dose: formatDose(doseAmount, record.doseUnit),
    doseAmount,
    doseUnit: record.doseUnit,
    applicationDate: formatDate(record.applicationDate),
    nextDoseDate: record.nextDoseDate ? formatDate(record.nextDoseDate) : null,
    observations: record.observations,
    status: record.status,
    voidReason: record.voidReason,
    voidedAt: record.voidedAt?.toISOString() ?? null,
    voidedBy: record.voidedBy
      ? {
          id: record.voidedBy.id,
          fullName: `${record.voidedBy.person.firstName} ${record.voidedBy.person.lastName}`.trim(),
        }
      : null,
    appliedBy: {
      id: record.appliedBy.id,
      fullName: `${record.appliedBy.person.firstName} ${record.appliedBy.person.lastName}`.trim(),
    },
    registeredAt: record.createdAt.toISOString(),
  };
}
