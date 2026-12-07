import { useEffect, useState } from 'react';
import { schedulingApi } from '../services/scheduling-api';
import type { BranchRecord } from '../types';
import { BranchList } from './branch-list';
import './branches.css';

// Administración de sucursales
export function BranchesPage() {
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let active = true;
    schedulingApi.listManagedBranches()
      .then((items) => {
        if (active) setBranches(items);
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
  }, []);

  return (
    <section className="inventory-page branches-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Sucursales</span>
          <h2>Sucursales</h2>
          <p>Selecciona una sucursal para consultar o modificar sus datos.</p>
        </div>
      </div>
      <div className="catalog-card">
        {loading ? (
          <div className="empty-state" role="status">Cargando sucursales…</div>
        ) : problem ? (
          <div className="branches-error" role="alert">{problem}</div>
        ) : branches.length === 0 ? (
          <div className="empty-state" role="status"><strong>No hay sucursales registradas</strong></div>
        ) : (
          <BranchList branches={branches} />
        )}
      </div>
    </section>
  );
}
