import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { useAuth } from '../../auth/auth-context';
import {
  dateTimeLabel,
  isPrintable,
  PRESCRIPTION_LIMITS as L,
  PRESCRIPTION_MESSAGES as M,
  prescriptionFileName,
} from '../prescription-rules';
import { prescriptionsApi } from '../services/prescriptions-api';
import type { Medication, PrescriptionView } from '../types';

export type DraftMedication = Medication & { key: string };

export const PRESCRIPTION_UNSAVED_CONFIRM = 'La receta tiene cambios sin guardar. ¿Desea cerrar sin guardar?';

let keySequence = 0;
const newKey = () => `medication-${++keySequence}`;

const toDraft = ({ id, position: _position, ...medication }: Medication & { id: string; position: number }): DraftMedication => ({
  ...medication,
  key: id,
});

const stripKey = ({ key: _key, ...medication }: DraftMedication): Medication => medication;

export type PrescriptionSnapshot = {
  dirty: boolean;
  hasSavedPrescription: boolean;
  itemsCount: number;
  generatingPdf: boolean;
  editable: boolean;
  canExportPdf: boolean;
  generatePdf: () => Promise<void>;
};

export function usePrescription(appointmentId: string, reloadKey = 0) {
  const { session, hasPermission } = useAuth();
  const { showToast, confirm } = useToast();
  const [view, setView] = useState<PrescriptionView | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [items, setItems] = useState<DraftMedication[]>([]);
  const [generalIndications, setGeneralIndicationsState] = useState('');
  const [observations, setObservationsState] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [openedAt] = useState(() => dateTimeLabel(new Date()));

  const apply = useCallback((next: PrescriptionView) => {
    setView(next);
    setItems(next.prescription?.items.map(toDraft) ?? []);
    setGeneralIndicationsState(next.prescription?.generalIndications ?? '');
    setObservationsState(next.prescription?.observations ?? '');
    setError('');
    setDirty(false);
  }, []);

  useEffect(() => {
    let active = true;
    prescriptionsApi
      .get(appointmentId)
      .then((next) => {
        if (active) apply(next);
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof ApiError ? cause.message : 'No se pudo cargar la receta médica.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [appointmentId, reloadKey, apply]);

  const editable = Boolean(view?.editable);
  const prescription = view?.prescription ?? null;
  const issuedAt = prescription?.issuedAtLabel ?? openedAt;
  const sessionName = [session?.user.firstName, session?.user.lastName].filter(Boolean).join(' ');
  const veterinarian = prescription?.issuedBy?.name ?? sessionName;
  const canExportPdf = Boolean(view && hasPermission('prescriptions:export'));

  const setGeneralIndications = (value: string) => {
    setGeneralIndicationsState(value);
    setDirty(true);
  };

  const setObservations = (value: string) => {
    setObservationsState(value);
    setDirty(true);
  };

  const addOrUpdateMedication = (medication: Medication, editingKey: string | null): boolean => {
    if (!editingKey && items.length >= L.items) {
      setError(M.itemsLimit);
      return false;
    }
    if (editingKey) {
      setItems((current) => current.map((item) => (item.key === editingKey ? { ...medication, key: editingKey } : item)));
    } else {
      setItems((current) => [...current, { ...medication, key: newKey() }]);
    }
    setError('');
    setDirty(true);
    return true;
  };

  const removeMedication = async (item: DraftMedication): Promise<boolean> => {
    const accepted = await confirm(`¿Desea retirar "${item.medicationName}" de la receta?`, 'Retirar', 'danger');
    if (!accepted) return false;
    setItems((current) => current.filter((entry) => entry.key !== item.key));
    setDirty(true);
    return true;
  };

  const reload = useCallback(async () => {
    try {
      apply(await prescriptionsApi.get(appointmentId));
    } catch {
      // Se conserva lo que el veterinario tenía en pantalla.
    }
  }, [appointmentId, apply]);

  const discardChanges = () => {
    if (view) apply(view);
  };

  const save = async () => {
    const indications = generalIndications.trim();
    const notes = observations.trim();
    const blocked =
      items.length === 0
        ? M.itemsRequired
        : indications.length > L.indicationsMax
          ? M.indicationsLength
          : notes.length > L.observationsMax
            ? M.observationsLength
            : '';
    if (blocked) {
      setError(blocked);
      showToast(blocked, 'error');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const saved = await prescriptionsApi.save(appointmentId, {
        generalIndications: indications || undefined,
        observations: notes || undefined,
        items: items.map(stripKey),
      });
      apply(saved);
      showToast(M.saved, 'success');
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : 'No se pudo guardar la receta médica.';
      setError(message);
      showToast(message, 'error');
      if (cause instanceof ApiError && cause.status === 409) await reload();
    } finally {
      setSaving(false);
    }
  };

  const generatePdf = useCallback(async () => {
    if (editable && dirty && items.length > 0) {
      setError(M.pdfUnsaved);
      showToast(M.pdfUnsaved, 'warning');
      return;
    }
    const saved = view?.prescription;
    if (!saved || !isPrintable(saved.items)) {
      setError(M.pdfIncomplete);
      showToast(M.pdfIncomplete, 'error');
      return;
    }

    setGeneratingPdf(true);
    try {
      const pdf = await prescriptionsApi.downloadPdf(appointmentId);
      const url = URL.createObjectURL(pdf);
      const link = document.createElement('a');
      link.href = url;
      link.download = prescriptionFileName(view.patient.name, saved.issuedAtLabel);
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(M.pdfGenerated, 'success');
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : 'No se pudo generar el PDF de la receta médica.';
      showToast(message, 'error');
    } finally {
      setGeneratingPdf(false);
    }
  }, [appointmentId, dirty, editable, items.length, showToast, view]);

  return {
    view,
    prescription,
    loading,
    loadError,
    editable,
    issuedAt,
    veterinarian,
    canExportPdf,
    items,
    generalIndications,
    observations,
    error,
    saving,
    dirty,
    generatingPdf,
    setGeneralIndications,
    setObservations,
    addOrUpdateMedication,
    removeMedication,
    discardChanges,
    save,
    generatePdf,
    reload,
  };
}
