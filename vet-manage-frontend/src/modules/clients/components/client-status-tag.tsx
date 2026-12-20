import { StatusTag, type StatusTagTone } from '../../../common/ui';
import type { ClientStatus } from '../types';

const STATUS_META: Record<ClientStatus, { label: string; tone: StatusTagTone }> = {
  ACTIVE: { label: 'Activo', tone: 'success' },
  INACTIVE: { label: 'Inactivo', tone: 'warning' },
  DEACTIVATED: { label: 'De baja', tone: 'neutral' },
};

export function ClientStatusTag({ status }: { status: ClientStatus }) {
  const { label, tone } = STATUS_META[status];
  return <StatusTag tone={tone}>{label}</StatusTag>;
}
