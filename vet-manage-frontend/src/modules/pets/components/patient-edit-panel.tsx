import { useCallback, useEffect, useId, useState } from 'react';
import { CheckIcon, PawIcon } from '../../../common/components/icons';
import { useToast } from '../../../common/components/toast-context';
import { SidePanel } from '../../../common/ui';
import { PATIENT_EDIT_MESSAGES } from '../schemas/patient';
import { breedApi } from '../services/breed.service';
import { patientApi } from '../services/patient.service';
import { speciesApi } from '../services/species.service';
import type { PatientChanges, PatientSearchItem, SpeciesOption } from '../types';
import { PatientEditForm } from './patient-edit-form';
import { getPetTone } from '../utils/patient-tone';

type PatientEditPanelProps = {
  patient: PatientSearchItem | null;
  onSaved: (updated: PatientSearchItem) => void;
  onClose: () => void;
};

export function PatientEditPanel({ patient, onSaved, onClose }: PatientEditPanelProps) {
  if (!patient) return null;
  return <PatientEditPanelContent key={patient.id} patient={patient} onSaved={onSaved} onClose={onClose} />;
}

function PatientEditPanelContent({
  patient,
  onSaved,
  onClose,
}: {
  patient: PatientSearchItem;
  onSaved: (updated: PatientSearchItem) => void;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const formId = useId();
  const [species, setSpecies] = useState<SpeciesOption[]>([]);
  const [speciesLoading, setSpeciesLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    speciesApi
      .listActiveSpecies()
      .then((loaded) => {
        if (!cancelled) setSpecies(loaded);
      })
      .catch((cause) => {
        if (!cancelled) {
          setSpecies([]);
          showToast(cause instanceof Error ? cause.message : 'No se pudieron cargar las especies', 'error');
        }
      })
      .finally(() => {
        if (!cancelled) setSpeciesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const loadBreeds = useCallback((speciesId: string) => breedApi.listActiveBreeds(speciesId), []);

  const handleSubmit = async (changes: PatientChanges) => {
    if (Object.keys(changes).length === 0) {
      showToast(PATIENT_EDIT_MESSAGES.noChanges, 'info');
      onClose();
      return;
    }
    setSaving(true);
    try {
      const updated = await patientApi.updatePatient(patient.id, changes);
      showToast('Datos del paciente actualizados exitosamente', 'success');
      onSaved(updated);
    } finally {
      setSaving(false);
    }
  };

  const tone = patient.status === 'DEACTIVATED' ? 'muted' : getPetTone(patient.name);

  const header = (
    <div className="patient-panel__header-main">
      <div className="patient-panel__avatar-ring">
        <span className={`patient-avatar patient-avatar--lg patient-avatar--${tone}`} aria-hidden="true">
          <PawIcon size={20} />
        </span>
      </div>
      <div className="patient-panel__identity">
        <span className="patient-panel__eyebrow">Editar paciente</span>
        <h2 className="patient-panel__name">{patient.name}</h2>
        <span className="patient-edit-panel__subtitle vm-table__num">
          {patient.code} · {patient.species.name}
        </span>
      </div>
    </div>
  );

  const footer = (
    <div className="patient-edit-panel__footer">
      <button type="button" className="vm-btn vm-btn--secondary" onClick={onClose} disabled={saving}>
        Cancelar
      </button>
      <button type="submit" form={formId} className="vm-btn vm-btn--primary" disabled={saving}>
        <CheckIcon size={15} />
        {saving ? 'Guardando…' : 'Guardar'}
      </button>
    </div>
  );

  return (
    <SidePanel
      open
      onClose={onClose}
      ariaLabel={`Editar a ${patient.name}`}
      className="patient-edit-panel"
      closeDisabled={saving}
      header={header}
      footer={footer}
    >
      <PatientEditForm
        formId={formId}
        patient={patient}
        species={species}
        speciesLoading={speciesLoading}
        loadBreeds={loadBreeds}
        onSubmit={handleSubmit}
        isLoading={saving}
      />
    </SidePanel>
  );
}
