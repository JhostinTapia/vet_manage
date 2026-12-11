import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { useAuth } from '../../auth/auth-context';
import type { RoomBranch, RoomRecord } from '../types';
import { ROOMS_PATH } from './paths';
import { roomsApi } from './rooms-api';
import './rooms.css';

// Consultorios y salas de cada sucursal
export function RoomsPage() {
  const { hasPermission } = useAuth();
  const { confirm, showToast } = useToast();
  const canManage = hasPermission('rooms:manage');

  const [branches, setBranches] = useState<RoomBranch[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [rooms, setRooms] = useState<RoomRecord[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [branchesError, setBranchesError] = useState('');
  const [roomsError, setRoomsError] = useState('');
  const [deactivatingId, setDeactivatingId] = useState('');

  useEffect(() => {
    let active = true;
    roomsApi.listBranches()
      .then((items) => {
        if (active) setBranches(items);
      })
      .catch((error: unknown) => {
        if (active) setBranchesError(error instanceof Error ? error.message : 'No se pudieron consultar las sucursales.');
      })
      .finally(() => {
        if (active) setLoadingBranches(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Al cambiar de sucursal se consultan sus consultorios.
  useEffect(() => {
    if (!selectedBranchId) return;

    let active = true;
    roomsApi.listByBranch(selectedBranchId)
      .then((items) => {
        if (active) setRooms(items);
      })
      .catch((error: unknown) => {
        if (active) setRoomsError(error instanceof Error ? error.message : 'No se pudieron consultar los consultorios.');
      })
      .finally(() => {
        if (active) setLoadingRooms(false);
      });
    return () => {
      active = false;
    };
  }, [selectedBranchId]);

  // La baja se confirma antes de ejecutarse; al cancelar, el consultorio permanece activo.
  async function deactivateRoom(room: RoomRecord) {
    const accepted = await confirm(
      `¿Dar de baja "${room.nombre}"? Dejará de estar disponible para nuevas citas; las citas ya registradas conservarán su asignación.`,
      'Sí, dar de baja',
      'danger',
    );
    if (!accepted) return;

    setDeactivatingId(room.id);
    try {
      const updated = await roomsApi.deactivate(room.id);
      setRooms((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      showToast('Consultorio dado de baja correctamente', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'No se pudo dar de baja el consultorio.', 'error');
    } finally {
      setDeactivatingId('');
    }
  }

  // Los estados de carga se actualizan al elegir la sucursal, no dentro del efecto.
  function selectBranch(sucursalId: string) {
    setSelectedBranchId(sucursalId);
    setRooms([]);
    setRoomsError('');
    setLoadingRooms(Boolean(sucursalId));
  }

  return (
    <section className="inventory-page rooms-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Consultorios</span>
          <h2>Consultorios y salas</h2>
          <p>Consulta los consultorios de una sucursal con su nombre y estado.</p>
        </div>
        {canManage && (
          <Link className="button button--primary" to={`${ROOMS_PATH}/new`}>Registrar consultorio</Link>
        )}
      </div>

      <div className="catalog-card">
        <div className="catalog-card__heading">
          <div>
            <h3>Consultorios por sucursal</h3>
            <p>Selecciona una sucursal para ver sus consultorios activos e inactivos.</p>
          </div>
        </div>

        <div className="rooms-filter">
          <label className="field">
            <span>Sucursal</span>
            <select
              value={selectedBranchId}
              onChange={(event) => selectBranch(event.target.value)}
              disabled={loadingBranches || branches.length === 0}
            >
              <option value="">
                {loadingBranches ? 'Cargando sucursales…' : branches.length === 0 ? 'No hay sucursales registradas' : 'Selecciona una sucursal'}
              </option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>{branch.nombre}</option>
              ))}
            </select>
          </label>
        </div>

        {branchesError ? (
          <div className="rooms-error" role="alert">{branchesError}</div>
        ) : !selectedBranchId ? (
          <div className="empty-state" role="status">
            <strong>Selecciona una sucursal para ver sus consultorios</strong>
          </div>
        ) : loadingRooms ? (
          <div className="empty-state" role="status">Cargando consultorios…</div>
        ) : roomsError ? (
          <div className="rooms-error" role="alert">{roomsError}</div>
        ) : rooms.length === 0 ? (
          <div className="empty-state" role="status">
            <strong>La sucursal no tiene consultorios registrados</strong>
          </div>
        ) : (
          <div className="product-table-wrap">
            <table className="product-table rooms-table" aria-label="Consultorios de la sucursal">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Estado</th>
                  {canManage && <th><span className="visually-hidden">Acciones</span></th>}
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id}>
                    <td><strong>{room.nombre}</strong></td>
                    <td>
                      <span className={`room-status ${room.estado ? 'room-status--active' : 'room-status--inactive'}`}>
                        {room.estado ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    {canManage && (
                      <td className="rooms-actions">
                        {room.estado && <>
                          <Link to={`${ROOMS_PATH}/${room.id}/edit`} aria-label={`Editar ${room.nombre}`}>Editar</Link>
                          <button
                            className="rooms-actions__danger"
                            type="button"
                            disabled={deactivatingId === room.id}
                            onClick={() => void deactivateRoom(room)}
                          >
                            {deactivatingId === room.id ? 'Dando de baja…' : 'Dar de baja'}
                          </button>
                        </>}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
