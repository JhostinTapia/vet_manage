import type { VaccinationChangeRecord } from '../repositories/vaccination.repository.js';
import { formatClinicDateTime, VACCINATION_CHANGE_FIELD_LABELS } from './vaccination-rules.js';

export type VaccinationChangeItem = {
  id: string;
  field: string;
  fieldLabel: string;
  previousValue: string | null;
  newValue: string | null;
  changedBy: { id: string; fullName: string };
  changedAt: string;
  changedAtLabel: string;
};

export function toVaccinationChangeItem(record: VaccinationChangeRecord): VaccinationChangeItem {
  return {
    id: record.id,
    field: record.field,
    fieldLabel: VACCINATION_CHANGE_FIELD_LABELS[record.field as keyof typeof VACCINATION_CHANGE_FIELD_LABELS] ?? record.field,
    previousValue: record.previousValue,
    newValue: record.newValue,
    changedBy: {
      id: record.changedBy.id,
      fullName: `${record.changedBy.person.firstName} ${record.changedBy.person.lastName}`.trim(),
    },
    changedAt: record.changedAt.toISOString(),
    changedAtLabel: formatClinicDateTime(record.changedAt),
  };
}
