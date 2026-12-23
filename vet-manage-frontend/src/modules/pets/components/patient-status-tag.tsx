import { StatusTag, type StatusTagTone } from '../../../common/ui';
import type { PatientStatus } from '../types';

const STATUS_META: Record<PatientStatus, { label: string; tone: StatusTagTone }> = {
  ACTIVE: { label: 'Activo', tone: 'success' },
  INACTIVE: { label: 'Inactivo', tone: 'warning' },
  DEACTIVATED: { label: 'De baja', tone: 'neutral' },
};

export function PatientStatusTag({ status }: { status: PatientStatus }) {
  const { label, tone } = STATUS_META[status];
  return <StatusTag tone={tone}>{label}</StatusTag>;
}
