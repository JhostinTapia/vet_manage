import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { schedulingApi } from '../services/scheduling-api';
import type { BranchRecord } from '../types';
import { BranchList } from './branch-list';
import './branches.css';

export function BranchesPage() {
  const { showToast, confirm } = useToast();
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    schedulingApi.listManagedBranches()
      .then((items) => {
        if (active) {
          setBranches(items);
          setProblem('');
        }
      })
      .catch((error: unknown) => {
        if (active) setProblem(error instanceof Error ? error.message : 'No se pudieron consultar las sucursales.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function deactivate(branch: BranchRecord) {
    const accepted = await confirm(
      `¿Confirma dar de baja la sucursal "${branch.nombre}"? Las citas existentes se conservarán.`,
      'Dar de baja',
      'danger',
    );
    if (!accepted) return;

    setPendingId(branch.id);
    try {
      await schedulingApi.deactivateBranch(branch.id);
      showToast('Sucursal dada de baja correctamente', 'success');
      setReloadKey((key) => key + 1);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo dar de baja la sucursal.', 'error');
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="inventory-page branches-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Sucursales</span>
          <h2>Sucursales</h2>
          <p>Consulta todas las sucursales; las inactivas no están disponibles para agendar.</p>
        </div>
        <Link className="button button--primary" to="/appointments/branches/new">Registrar sucursal</Link>
      </div>
      <div className="catalog-card">
        <div className="catalog-card__heading">
          <div>
            <h3>Sucursales registradas</h3>
            <p>Se muestran sucursales activas e inactivas.</p>
          </div>
        </div>
        {loading ? (
          <div className="empty-state" role="status">Cargando sucursales…</div>
        ) : problem ? (
          <div className="branches-error" role="alert">{problem}</div>
        ) : branches.length === 0 ? (
          <div className="empty-state" role="status"><strong>No hay sucursales registradas</strong></div>
        ) : (
          <BranchList branches={branches} pendingId={pendingId} onDeactivate={deactivate} />
        )}
      </div>
    </section>
  );
}
