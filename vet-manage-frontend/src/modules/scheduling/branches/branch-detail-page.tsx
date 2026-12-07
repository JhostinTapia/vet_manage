import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { schedulingApi } from '../services/scheduling-api';
import type { BranchRecord } from '../types';
import './branches.css';

export function BranchDetailPage() {
  const { id } = useParams();
  const [branch, setBranch] = useState<BranchRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let active = true;
    if (!id) return;

    schedulingApi.getManagedBranch(id)
      .then((item) => {
        if (active) setBranch(item);
      })
      .catch((error: unknown) => {
        if (active) setProblem(error instanceof Error ? error.message : 'No se pudo consultar la sucursal.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (!id) {
    return (
      <section className="inventory-page branches-page">
        <Link className="back-link" to="/appointments/branches">← Volver a sucursales</Link>
        <div className="branches-error" role="alert">La sucursal no existe</div>
      </section>
    );
  }

  return (
    <section className="inventory-page branches-page">
      <Link className="back-link" to="/appointments/branches">← Volver a sucursales</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Sucursales</span>
          <h2>Ficha de sucursal</h2>
        </div>
        <Link className="button button--primary" to={`/appointments/branches/${encodeURIComponent(id)}/edit`}>Modificar</Link>
      </div>
      {loading ? (
        <div className="catalog-card"><div className="empty-state" role="status">Cargando sucursal…</div></div>
      ) : problem ? (
        <div className="branches-error" role="alert">{problem}</div>
      ) : branch ? (
        <div className="catalog-card branch-detail">
          <dl>
            <div><dt>Nombre</dt><dd>{branch.nombre}</dd></div>
            <div><dt>Dirección</dt><dd>{branch.direccion}</dd></div>
            <div><dt>Estado</dt><dd><span className={`branch-status ${branch.estado ? 'branch-status--active' : 'branch-status--inactive'}`}>
              {branch.estado ? 'Activa' : 'Inactiva'}
            </span></dd></div>
          </dl>
        </div>
      ) : null}
    </section>
  );
}
