import { useCallback, useState } from 'react';
import { useToast } from '../../../common/components/toast-context';
import { patientApi } from '../services/patient.service';
import type { PatientSearchItem } from '../types';

export const DEACTIVATION_REASON_MAX = 500;
export const DEACTIVATION_REASON_REQUIRED = 'Ingrese el motivo de la baja';

export function usePatientStatusActions(onUpdated: (patient: PatientSearchItem) => void) {
  const { showToast } = useToast();
  const [inactivatingPatient, setInactivatingPatient] = useState<PatientSearchItem | null>(null);
  const [activatingPatient, setActivatingPatient] = useState<PatientSearchItem | null>(null);
  const [deactivatingPatient, setDeactivatingPatient] = useState<PatientSearchItem | null>(null);
  const [deactivationReason, setDeactivationReason] = useState('');
  const [deactivationError, setDeactivationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openInactivate = useCallback((patient: PatientSearchItem) => {
    setInactivatingPatient(patient);
  }, []);

  const openActivate = useCallback((patient: PatientSearchItem) => {
    setActivatingPatient(patient);
  }, []);

  const openDeactivate = useCallback((patient: PatientSearchItem) => {
    setDeactivatingPatient(patient);
    setDeactivationReason('');
    setDeactivationError(null);
  }, []);

  const closeAll = useCallback(() => {
    if (submitting) return;
    setInactivatingPatient(null);
    setActivatingPatient(null);
    setDeactivatingPatient(null);
    setDeactivationReason('');
    setDeactivationError(null);
  }, [submitting]);

  const confirmInactivate = useCallback(async () => {
    if (!inactivatingPatient) return;
    setSubmitting(true);
    try {
      await patientApi.inactivatePatient(inactivatingPatient.id);
      const updated: PatientSearchItem = { ...inactivatingPatient, status: 'INACTIVE' };
      onUpdated(updated);
      showToast('Paciente inactivado exitosamente', 'success');
      setInactivatingPatient(null);
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : 'No se pudo inactivar el paciente', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [inactivatingPatient, onUpdated, showToast]);

  const confirmActivate = useCallback(async () => {
    if (!activatingPatient) return;
    setSubmitting(true);
    try {
      await patientApi.activatePatient(activatingPatient.id);
      const updated: PatientSearchItem = { ...activatingPatient, status: 'ACTIVE' };
      onUpdated(updated);
      showToast('Paciente activado exitosamente', 'success');
      setActivatingPatient(null);
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : 'No se pudo activar el paciente', 'error');
      setActivatingPatient(null);
    } finally {
      setSubmitting(false);
    }
  }, [activatingPatient, onUpdated, showToast]);

  const confirmDeactivate = useCallback(async () => {
    if (!deactivatingPatient) return;
    const reason = deactivationReason.trim();
    if (!reason) {
      setDeactivationError(DEACTIVATION_REASON_REQUIRED);
      return;
    }
    setSubmitting(true);
    setDeactivationError(null);
    try {
      const deactivated = await patientApi.deactivatePatient(deactivatingPatient.id, reason);
      const updated: PatientSearchItem = { ...deactivatingPatient, ...deactivated };
      onUpdated(updated);
      showToast('Paciente dado de baja exitosamente', 'success');
      setDeactivatingPatient(null);
      setDeactivationReason('');
    } catch (cause) {
      setDeactivationError(cause instanceof Error ? cause.message : 'No se pudo dar de baja el paciente');
    } finally {
      setSubmitting(false);
    }
  }, [deactivatingPatient, deactivationReason, onUpdated, showToast]);

  return {
    inactivatingPatient,
    activatingPatient,
    deactivatingPatient,
    deactivationReason,
    setDeactivationReason: (value: string) => {
      setDeactivationReason(value.slice(0, DEACTIVATION_REASON_MAX));
      setDeactivationError(null);
    },
    deactivationError,
    submitting,
    openInactivate,
    openActivate,
    openDeactivate,
    closeAll,
    confirmInactivate,
    confirmActivate,
    confirmDeactivate,
  };
}

export type PatientStatusActions = ReturnType<typeof usePatientStatusActions>;
