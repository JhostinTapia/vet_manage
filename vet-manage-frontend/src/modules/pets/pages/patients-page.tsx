import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PawIcon, PlusIcon } from '../../../common/components/icons';
import { EmptyState, PageHeader, SearchInput } from '../../../common/ui';
import { useAuth } from '../../auth/auth-context';
import { PatientEditPanel } from '../components/patient-edit-panel';
import { PatientStatusDialogs } from '../components/patient-status-dialogs';
import { PatientStatusTag } from '../components/patient-status-tag';
import { PatientSummaryPanel } from '../components/patient-summary-panel';
import { getPetTone } from '../utils/patient-tone';
import { EMPTY_RESULT_MESSAGE, usePatientQuery } from '../hooks/use-patient-query';
import { usePatientStatusActions } from '../hooks/use-patient-status-actions';
import { GENDER_LABELS, type PatientSearchItem } from '../types';
import { formatPatientAge } from '../utils/patient-age';
import './patients.css';

export function PatientsPage() {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('pets:create');
  const canUpdate = hasPermission('pets:update');
  const canInactivate = hasPermission('pets:inactivate');
  const canActivate = hasPermission('pets:activate');
  const canDeactivate = hasPermission('pets:deactivate');

  const {
    search,
    setSearch,
    query,
    result,
    loading,
    error,
    validationError,
    setValidationError,
    runSearch,
    clearSearch,
    goToPage,
    replaceItem,
    totalPages,
  } = usePatientQuery();

  const [selectedPatient, setSelectedPatient] = useState<PatientSearchItem | null>(null);
  const [editingPatient, setEditingPatient] = useState<PatientSearchItem | null>(null);

  const handlePatientUpdated = (updated: PatientSearchItem) => {
    replaceItem(updated);
    setSelectedPatient((current) => (current?.id === updated.id ? updated : current));
  };

  const statusActions = usePatientStatusActions(handlePatientUpdated);

  const hasSearchTerm = search.trim().length > 0 || Boolean(query.search);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    runSearch();
  };

  return (
    <section className="patients-page vm-scope">
      <PageHeader
        breadcrumb="Atención / Pacientes"
        title="Pacientes"
        description="Consulte los pacientes registrados y abra su ficha clínica."
        actions={
          canCreate ? (
            <Link className="vm-btn vm-btn--primary" to="/pets/new">
              <PlusIcon size={15} />
              Registrar paciente
            </Link>
          ) : undefined
        }
      />

      <div className="vm-card">
        <div className="patients-toolbar">
          <form className="patients-toolbar__search" onSubmit={submitSearch}>
            <SearchInput
              label="Buscar pacientes"
              value={search}
              placeholder="Buscar por nombre, código, cédula o propietario"
              onChange={(value) => {
                setSearch(value);
                if (validationError) setValidationError(null);
              }}
            />
            <button className="vm-btn vm-btn--secondary" type="submit">
              Buscar
            </button>
            {hasSearchTerm && (
              <button className="vm-btn vm-btn--secondary" type="button" onClick={clearSearch}>
                Limpiar
              </button>
            )}
          </form>
        </div>

        {validationError && (
          <div className="patients-toolbar__notice">
            <div className="patients-alert" role="alert">{validationError}</div>
          </div>
        )}

        {loading ? (
          <div className="patients-state">Cargando pacientes…</div>
        ) : error ? (
          <div className="patients-state">
            <div className="patients-alert" role="alert">{error}</div>
          </div>
        ) : result.items.length === 0 ? (
          <EmptyState title={EMPTY_RESULT_MESSAGE} />
        ) : (
          <div className="vm-table-wrap">
            <table className="vm-table patients-table" aria-label="Pacientes">
              <thead>
                <tr>
                  <th scope="col">Paciente</th>
                  <th scope="col">Especie y raza</th>
                  <th scope="col">Sexo y edad</th>
                  <th scope="col">Propietario</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="vm-table__actions-col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((patient) => {
                  const muted = patient.status === 'DEACTIVATED';
                  const tone = muted ? 'muted' : getPetTone(patient.name);
                  return (
                    <tr
                      key={patient.id}
                      className="vm-table__row--clickable"
                      onClick={() => setSelectedPatient(patient)}
                    >
                      <th scope="row">
                        <div className="patients-cell__pet">
                          <span className={`patient-avatar patient-avatar--md patient-avatar--${tone}`} aria-hidden="true">
                            <PawIcon size={15} />
                          </span>
                          <div className="patients-cell__text">
                            <span className={`patients-cell__name${muted ? ' patients-cell__name--muted' : ''}`}>
                              {patient.name}
                            </span>
                            <span className="patients-cell__sub vm-table__num">{patient.code}</span>
                          </div>
                        </div>
                      </th>
                      <td>
                        <div className="patients-cell__text">
                          <span>{patient.species.name}</span>
                          <span className="patients-cell__sub">{patient.breed.name}</span>
                        </div>
                      </td>
                      <td>
                        <div className="patients-cell__text">
                          <span>{GENDER_LABELS[patient.gender]}</span>
                          <span className="patients-cell__sub vm-table__num">{formatPatientAge(patient.birthDate)}</span>
                        </div>
                      </td>
                      <td>
                        <div className="patients-cell__text">
                          <span>{patient.client.firstName} {patient.client.lastName}</span>
                          <span className="patients-cell__sub vm-table__num">{patient.client.identification}</span>
                        </div>
                      </td>
                      <td>
                        <PatientStatusTag status={patient.status} />
                      </td>
                      <td className="vm-table__actions-col">
                        <button
                          type="button"
                          className="vm-btn vm-btn--secondary vm-btn--sm"
                          aria-label={`Ver resumen de ${patient.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedPatient(patient);
                          }}
                        >
                          Ver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="patients-pagination">
          <span>{result.total} pacientes</span>
          <div className="patients-pagination__controls">
            <button
              className="vm-btn vm-btn--secondary vm-btn--sm"
              type="button"
              disabled={loading || result.page <= 1}
              onClick={() => goToPage(result.page - 1)}
            >
              Anterior
            </button>
            <span className="patients-pagination__page">
              Página {result.page} de {totalPages}
            </span>
            <button
              className="vm-btn vm-btn--secondary vm-btn--sm"
              type="button"
              disabled={loading || result.page >= totalPages}
              onClick={() => goToPage(result.page + 1)}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      <PatientSummaryPanel
        patient={editingPatient ? null : selectedPatient}
        permissions={{ canUpdate, canInactivate, canActivate, canDeactivate }}
        onEdit={(patient) => setEditingPatient(patient)}
        onInactivate={statusActions.openInactivate}
        onActivate={statusActions.openActivate}
        onDeactivate={statusActions.openDeactivate}
        onClose={() => setSelectedPatient(null)}
      />

      <PatientEditPanel
        patient={editingPatient}
        onSaved={(updated) => {
          handlePatientUpdated(updated);
          setEditingPatient(null);
          setSelectedPatient(updated);
        }}
        onClose={() => setEditingPatient(null)}
      />

      <PatientStatusDialogs actions={statusActions} />
    </section>
  );
}
