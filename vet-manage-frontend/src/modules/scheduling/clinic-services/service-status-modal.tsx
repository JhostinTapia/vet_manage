import type { ClinicServiceCatalogItem } from './types';
import './service-status-modal.css';

type Props = {
  service: ClinicServiceCatalogItem;
  submitting: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

const StatusBadge = ({ active }: { active: boolean }) => (
  <span className={`service-status-badge service-status-badge--${active ? 'active' : 'inactive'}`}>
    {active ? 'Activo' : 'Inactivo'}
  </span>
);

export function ServiceStatusModal({ service, submitting, onConfirm, onClose }: Props) {
  const inactivating = service.estado;
  const variant = inactivating ? 'inactivate' : 'activate';

  return (
    <div
      className="service-status-modal-backdrop"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="service-status-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="service-status-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="service-status-modal__header">
          <div className="service-status-modal__title-wrap">
            <span className="service-status-modal__eyebrow">Gestión de servicio</span>
            <h3 id="service-status-dialog-title">{inactivating ? 'Inactivar servicio' : 'Reactivar servicio'}</h3>
          </div>
          <button className="service-status-modal__close" type="button" aria-label="Cerrar" disabled={submitting} onClick={onClose}>
            ×
          </button>
        </div>

        <div className="service-status-modal__body">
          <div className="service-status-modal__card">
            <div className="service-status-modal__info">
              <strong>{service.nombre}</strong>
              <span>
                {service.sucursalesConTarifa.length > 0
                  ? `Con tarifa en ${service.sucursalesConTarifa.map((branch) => branch.nombre).join(', ')}`
                  : 'Sin tarifa en las sucursales'}
              </span>
            </div>
            <div className="service-status-modal__transition">
              <StatusBadge active={service.estado} />
              <span className="service-status-modal__arrow" aria-hidden="true">→</span>
              <StatusBadge active={!service.estado} />
            </div>
          </div>

          <p className="service-status-modal__description">
            {inactivating
              ? 'No se podrán registrar citas nuevas de este servicio en ninguna sucursal. Las citas registradas y sus tarifas se conservan.'
              : 'Se podrán registrar citas nuevas de este servicio con las tarifas que conserva en cada sucursal.'}
          </p>
        </div>

        <div className="service-status-modal__actions">
          <button className="button button--ghost" type="button" disabled={submitting} onClick={onClose}>
            Cancelar
          </button>
          <button
            className={`button service-status-modal__confirm service-status-modal__confirm--${variant}`}
            type="button"
            disabled={submitting}
            onClick={onConfirm}
          >
            {submitting ? 'Guardando…' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}
