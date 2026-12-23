import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '../../../common/ui';
import { ClientRegisterForm } from '../components/client-register-form';

export function ClientRegisterPage() {
  const navigate = useNavigate();

  return (
    <section className="client-register-page vm-scope">
      <PageHeader
        breadcrumb={
          <>
            <Link to="/clients">Clientes</Link>
            <span aria-hidden="true">/</span>
            <span>Registrar cliente</span>
          </>
        }
        title="Registrar cliente"
        description="Los campos con * son obligatorios. Después podrás registrar sus mascotas."
      />

      <ClientRegisterForm onSuccess={() => navigate('/clients')} />
    </section>
  );
}
