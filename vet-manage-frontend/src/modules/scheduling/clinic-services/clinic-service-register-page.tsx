import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { ClinicServiceForm } from './clinic-service-form';
import { clinicServicesApi } from './clinic-services-api';
import type { ClinicServiceDraft } from './types';
import './clinic-services.css';

export const CLINIC_SERVICES_PATH = '/appointments/clinic-services';

// registrar un servicio de atención.
export function ClinicServiceRegisterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Si la API rechaza el servicio, el error vuelve al formulario para mostrarlo.
  async function register(draft: ClinicServiceDraft) {
    await clinicServicesApi.register(draft);
    showToast('Servicio registrado correctamente', 'success');
    navigate(CLINIC_SERVICES_PATH);
  }

  return (
    <section className="inventory-page inventory-form-page clinic-services-page">
      <Link className="back-link" to={CLINIC_SERVICES_PATH}>← Volver a servicios</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Servicios</span>
          <h2>Registrar servicio</h2>
          <p>Agrega un servicio de atención con su nombre y descripción para ofrecerlo en las sucursales.</p>
        </div>
      </div>

      <ClinicServiceForm onSubmit={register} cancelTo={CLINIC_SERVICES_PATH} />
    </section>
  );
}
