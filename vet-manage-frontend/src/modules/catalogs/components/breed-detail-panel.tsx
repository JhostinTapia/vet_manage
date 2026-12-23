import { SidePanel, StatusTag } from '../../../common/ui';
import type { Breed } from '../../pets/types';
import { formatCatalogDate, getCatalogInitials, getCatalogTone } from '../catalog-tone';

type Props = {
  breed: Breed | null;
  speciesName: string;
  onClose: () => void;
  canUpdate: boolean;
  canChangeStatus: boolean;
  onEdit: (breed: Breed) => void;
  onRequestToggle: (breed: Breed) => void;
};

export function BreedDetailPanel({
  breed,
  speciesName,
  onClose,
  canUpdate,
  canChangeStatus,
  onEdit,
  onRequestToggle,
}: Props) {
  if (!breed) return null;

  const [bg, fg] = getCatalogTone(breed.name, breed.isActive);
  const hasFooter = canUpdate || canChangeStatus;

  return (
    <SidePanel
      open
      onClose={onClose}
      ariaLabel="Detalle de la raza"
      header={(
        <div className="cat-panel-head">
          <span
            className="cat-panel-head__icon cat-panel-head__icon--round"
            style={{ background: bg, color: fg }}
          >
            {getCatalogInitials(breed.name)}
          </span>
          <div className="cat-panel-head__copy">
            <span className="cat-panel-head__eyebrow">Raza</span>
            <h2 className="cat-panel-head__title">{breed.name}</h2>
            <div style={{ alignSelf: 'flex-start' }}>
              <StatusTag tone={breed.isActive ? 'success' : 'warning'}>
                {breed.isActive ? 'Activo' : 'Inactivo'}
              </StatusTag>
            </div>
          </div>
        </div>
      )}
      footer={
        hasFooter ? (
          <div className="cat-panel-footer">
            <div>
              {canUpdate && (
                <button
                  type="button"
                  className="vm-btn vm-btn--secondary"
                  onClick={() => onEdit(breed)}
                >
                  Editar datos
                </button>
              )}
            </div>
            {canChangeStatus && (
              <button
                type="button"
                className={breed.isActive ? 'vm-btn vm-btn--danger' : 'vm-btn vm-btn--primary'}
                onClick={() => onRequestToggle(breed)}
              >
                {breed.isActive ? 'Inactivar' : 'Activar'}
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      {!breed.isActive && (
        <div className="cat-note">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4.5M12 16h.01" />
          </svg>
          Raza inactiva: no se puede elegir al registrar nuevos pacientes. Los pacientes existentes conservan esta raza.
        </div>
      )}

      <dl className="cat-dl">
        <dt>Especie</dt>
        <dd>{speciesName || '—'}</dd>
        <dt>Descripción</dt>
        <dd>{breed.description || 'Sin descripción'}</dd>
        <dt>Actualizada</dt>
        <dd className="cat-num">{formatCatalogDate(breed.updatedAt)}</dd>
      </dl>
    </SidePanel>
  );
}
