import { SidePanel, StatusTag } from '../../../common/ui';
import type { Breed, Species } from '../../pets/types';
import { formatCatalogDate, getCatalogTone } from '../catalog-tone';
import { SpeciesIcon } from './species-icon';

type Props = {
  species: Species | null;
  breeds: Breed[];
  onClose: () => void;
  canUpdate: boolean;
  canChangeStatus: boolean;
  canCreateBreed: boolean;
  onEdit: (species: Species) => void;
  onRequestToggle: (species: Species) => void;
  onAddBreed: (species: Species) => void;
};

export function SpeciesDetailPanel({
  species,
  breeds,
  onClose,
  canUpdate,
  canChangeStatus,
  canCreateBreed,
  onEdit,
  onRequestToggle,
  onAddBreed,
}: Props) {
  if (!species) return null;

  const [bg, fg] = getCatalogTone(species.name, species.isActive);
  const hasFooter = canUpdate || canChangeStatus;

  return (
    <SidePanel
      open
      onClose={onClose}
      ariaLabel="Detalle de la especie"
      header={(
        <div className="cat-panel-head">
          <span
            className="cat-panel-head__icon cat-panel-head__icon--round"
            style={{ background: bg, color: fg }}
          >
            <SpeciesIcon name={species.name} size={22} />
          </span>
          <div className="cat-panel-head__copy">
            <span className="cat-panel-head__eyebrow">Especie</span>
            <h2 className="cat-panel-head__title">{species.name}</h2>
            <div style={{ alignSelf: 'flex-start' }}>
              <StatusTag tone={species.isActive ? 'success' : 'warning'}>
                {species.isActive ? 'Activo' : 'Inactivo'}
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
                  onClick={() => onEdit(species)}
                >
                  Editar datos
                </button>
              )}
            </div>
            {canChangeStatus && (
              <button
                type="button"
                className={species.isActive ? 'vm-btn vm-btn--danger' : 'vm-btn vm-btn--primary'}
                onClick={() => onRequestToggle(species)}
              >
                {species.isActive ? 'Inactivar' : 'Activar'}
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      {!species.isActive && (
        <div className="cat-note">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none', marginTop: 1 }}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v4.5M12 16h.01" />
          </svg>
          Especie inactiva: no se puede elegir al registrar razas ni pacientes. Sus razas y pacientes registrados se conservan.
        </div>
      )}

      <dl className="cat-dl">
        <dt>Descripción</dt>
        <dd>{species.description || 'Sin descripción'}</dd>
        <dt>Actualizada</dt>
        <dd className="cat-num">{formatCatalogDate(species.updatedAt)}</dd>
      </dl>

      <div className="cat-sect">
        <h3 className="cat-sect__title">
          Razas
          <span className="cat-pill-blue">{breeds.length}</span>
        </h3>
        {breeds.length > 0 ? (
          breeds.map((breed) => (
            <div key={breed.id} className="cat-item">
              <span className="cat-txt">
                <span className="cat-nm" style={{ fontSize: 13 }}>{breed.name}</span>
                <span className="cat-sub">{breed.description || 'Sin descripción'}</span>
              </span>
              <StatusTag tone={breed.isActive ? 'success' : 'warning'}>
                {breed.isActive ? 'Activa' : 'Inactiva'}
              </StatusTag>
            </div>
          ))
        ) : (
          <div className="cat-item cat-item--empty">Todavía no tiene razas</div>
        )}

        {species.isActive && canCreateBreed && (
          <button
            type="button"
            className="cat-add-dashed"
            onClick={() => onAddBreed(species)}
          >
            + Nueva raza de {species.name}
          </button>
        )}
      </div>
    </SidePanel>
  );
}
