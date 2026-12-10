import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { ClinicServiceForm } from './clinic-service-form';
import type { ClinicServiceForm as FormValues } from './clinic-service-form-schema';
import { clinicServicesApi } from './clinic-services-api';
import { CLINIC_SERVICES_PATH } from './clinic-service-register-page';
import type { ClinicService, ClinicServiceDraft } from './types';
import './clinic-services.css';

const toFormValues = (service: ClinicService): FormValues => ({
  nombre: service.nombre,
  descripcion: service.descripcion,
  duracionMaximaMin: String(service.duracionMaximaMin),
});

// Modificar el nombre, la descripción o la duración máxima de un servicio.
export function ClinicServiceModifyPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [service, setService] = useState<ClinicService | null>(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    clinicServicesApi
      .get(id)
      .then((data) => {
        if (active) setService(data);
      })
      .catch((cause: unknown) => {
        if (active) setLoadError(cause instanceof Error ? cause.message : 'No se pudo cargar el servicio.');
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Si la API rechaza el cambio, el error vuelve al formulario para mostrarlo.
  async function modify(draft: ClinicServiceDraft) {
    await clinicServicesApi.modify(id, draft);
    showToast('Servicio actualizado correctamente', 'success');
    navigate(CLINIC_SERVICES_PATH);
  }

  return (
    <section className="inventory-page inventory-form-page clinic-services-page">
      <Link className="back-link" to={CLINIC_SERVICES_PATH}>← Volver a servicios</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Servicios</span>
          <h2>{service ? `Modificar ${service.nombre}` : 'Modificar servicio'}</h2>
          <p>Corrige el nombre o la descripción que ven la recepción y los clientes al reservar.</p>
        </div>
      </div>

      {loadError ? (
        <div className="clinic-services-error clinic-services-error--page" role="alert">{loadError}</div>
      ) : !service ? (
        <div className="catalog-card"><div className="empty-state">Cargando servicio…</div></div>
      ) : (
        <ClinicServiceForm
          key={service.id}
          initialValues={toFormValues(service)}
          onSubmit={modify}
          cancelTo={CLINIC_SERVICES_PATH}
          submitLabel="Guardar cambios"
          sectionDescription="Las citas registradas y las tarifas del servicio se conservan."
        />
      )}
    </section>
  );
}
