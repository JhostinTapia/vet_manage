import { useState } from 'react';
import type { ComponentType } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import logo from '../../assets/logo.jpeg';
import { useAuth } from '../../modules/auth/auth-context';
import { SCHEDULING_SECTIONS } from '../../modules/scheduling/navigation';
import { NotificationsBell } from '../../modules/notifications/components/notifications-bell';
import {
  BoxIcon,
  BuildingIcon,
  CalendarIcon,
  ChevronDownIcon,
  DoorIcon,
  FolderIcon,
  HeartIcon,
  HomeIcon,
  IdCardIcon,
  PackageIcon,
  PawIcon,
  SearchIcon,
  ShieldIcon,
  TagIcon,
  UserIcon,
  UsersIcon,
  WalletIcon,
} from '../components/icons';
import './app-shell.css';
import { UserMenu } from './user-menu';

// permission puede ser una lista: basta con tener uno de esos permisos.
type NavItem = { label: string; to: string; icon: ComponentType<{ size?: number }>; permission?: string | readonly string[] };

// Cada sección se muestra únicamente si el usuario tiene su permiso de lectura.
const attentionNavigation: NavItem[] = [
  { label: 'Resumen', to: '/', icon: HomeIcon },
  { label: 'Pacientes', to: '/pets', icon: PawIcon, permission: 'pets:read' },
  { label: 'Clientes', to: '/clients', icon: UsersIcon, permission: 'clients:read' },
];

function SpeciesNavIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 4.5l3.6 3.8h6.8L19 4.5v7.8c0 4.4-3.1 7.8-7 7.8s-7-3.4-7-7.8z" />
      <path d="M9.5 12.6h.01M14.5 12.6h.01" />
    </svg>
  );
}

function ProceduresNavIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="4.5" width="14" height="16.5" rx="2.5" />
      <path d="M9 3h6v3H9zM12 10.5v6M9 13.5h6" />
    </svg>
  );
}

const catalogsNavigation: NavItem[] = [
  { label: 'Especies y razas', to: '/catalogs/species', icon: SpeciesNavIcon, permission: ['species:read', 'breeds:read'] },
  { label: 'Procedimientos', to: '/catalogs/procedures', icon: ProceduresNavIcon, permission: 'procedures:read' },
];

const salesNavigation: NavItem[] = [
  { label: 'Nueva venta', to: '/inventory/sales/new', icon: WalletIcon, permission: 'inventory:register-exit' },
  { label: 'Historial de ventas', to: '/inventory/sales', icon: WalletIcon, permission: 'inventory:read' },
];

const schedulingIcons: Record<string, NavItem['icon']> = {
  resources: SearchIcon,
  'work-schedules': CalendarIcon,
  'saturday-shifts': UsersIcon,
  'my-availability': UserIcon,
  blocks: ShieldIcon,
  rates: WalletIcon,
  'clinic-services': HeartIcon,
  branches: BuildingIcon,
  rooms: DoorIcon,
};

// El grupo Agenda se oculta si el usuario no tiene permiso para ninguna sección.
const schedulingNavigation: NavItem[] = SCHEDULING_SECTIONS.map(({ label, path, permission }) => ({
  label,
  to: `/appointments/${path}`,
  icon: schedulingIcons[path] ?? CalendarIcon,
  permission,
}));

const inventoryNavigation: NavItem[] = [
  { label: 'Productos', to: '/inventory/products', icon: PackageIcon, permission: 'inventory:read' },
  { label: 'Proveedores', to: '/inventory/suppliers', icon: UsersIcon, permission: 'suppliers:read' },
  { label: 'Órdenes de compra', to: '/inventory/purchase-orders', icon: WalletIcon, permission: 'purchase-orders:read' },
  { label: 'Categorías', to: '/inventory/categories', icon: FolderIcon, permission: 'inventory:read' },
  { label: 'Marcas', to: '/inventory/brands', icon: TagIcon, permission: 'inventory:read' },
  { label: 'Entrada de lotes', to: '/inventory/batches/new', icon: BoxIcon, permission: 'inventory:register-entry' },
  { label: 'Baja de lotes', to: '/inventory/write-offs/new', icon: BoxIcon, permission: 'inventory:register-write-off' },
  { label: 'Insumos utilizados', to: '/inventory/clinical-uses/new', icon: PawIcon, permission: 'supplies-used:create' },
  { label: 'Devoluciones de accesorios', to: '/inventory/sale-returns/new', icon: PackageIcon, permission: 'inventory:register-sale-return' },
  { label: 'Historial de movimientos', to: '/inventory/movements', icon: FolderIcon, permission: 'inventory:read-reports' },
];

const administrationNavigation: NavItem[] = [
  { label: 'Usuarios', to: '/users', icon: IdCardIcon, permission: 'users:read' },
  { label: 'Permisos por rol', to: '/roles/permissions', icon: ShieldIcon, permission: 'roles:manage-permissions' },
];

const linkClass = (base: string) => ({ isActive }: { isActive: boolean }) =>
  isActive ? `${base} ${base}--active` : base;

export function AppShell() {
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [schedulingOpen, setSchedulingOpen] = useState(false);
  const { hasPermission } = useAuth();
  const allowed = (permission: NavItem['permission']) =>
    !permission || (typeof permission === 'string' ? hasPermission(permission) : permission.some(hasPermission));
  const visible = (items: NavItem[]) => items.filter((item) => allowed(item.permission));
  const visibleScheduling = visible(schedulingNavigation);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <img src={logo} alt="" className="sidebar-brand__logo" />
          <div>
            <strong>VetManage</strong>
            <span>Gestión veterinaria</span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Navegación principal">
          <span className="sidebar-nav__label">Atención</span>
          {visible(attentionNavigation).map(({ label, to, icon: ItemIcon }) => (
            <NavLink key={to} to={to} end={to === '/'} className={linkClass('sidebar-link')}>
              <ItemIcon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}

          {visible(catalogsNavigation).length > 0 && (
            <>
              <span className="sidebar-nav__label">Catálogos</span>
              {visible(catalogsNavigation).map(({ label, to, icon: ItemIcon }) => (
                <NavLink key={to} to={to} className={linkClass('sidebar-link')}>
                  <ItemIcon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </>
          )}

          <span className="sidebar-nav__label">Operación</span>
          {visible(salesNavigation).map(({ label, to, icon: ItemIcon }) => (
            <NavLink key={to} to={to} className={linkClass('sidebar-link')}>
              <ItemIcon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
          {visibleScheduling.length > 0 && (
            <>
              <button
                className="sidebar-link sidebar-group__trigger"
                type="button"
                aria-expanded={schedulingOpen}
                onClick={() => setSchedulingOpen((open) => !open)}
              >
                <CalendarIcon size={18} />
                <span>Agenda</span>
                <ChevronDownIcon size={16} className={`sidebar-group__chevron${schedulingOpen ? ' sidebar-group__chevron--open' : ''}`} />
              </button>
              {schedulingOpen && (
                <div className="sidebar-group__items">
                  {visibleScheduling.map(({ label, to, icon: ItemIcon }) => (
                    <NavLink key={to} to={to} className={linkClass('sidebar-sublink')}>
                      <ItemIcon size={16} />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </>
          )}

          <button
            className="sidebar-link sidebar-group__trigger"
            type="button"
            aria-expanded={inventoryOpen}
            onClick={() => setInventoryOpen((open) => !open)}
          >
            <BoxIcon size={18} />
            <span>Inventario</span>
            <ChevronDownIcon size={16} className={`sidebar-group__chevron${inventoryOpen ? ' sidebar-group__chevron--open' : ''}`} />
          </button>
          {inventoryOpen && (
            <div className="sidebar-group__items">
              {visible(inventoryNavigation).map(({ label, to, icon: ItemIcon }) => (
                <NavLink key={to} to={to} className={linkClass('sidebar-sublink')}>
                  <ItemIcon size={16} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </div>
          )}

          {visible(administrationNavigation).length > 0 && (
            <>
              <span className="sidebar-nav__label">Administración</span>
              {visible(administrationNavigation).map(({ label, to, icon: ItemIcon }) => (
                <NavLink key={to} to={to} className={linkClass('sidebar-link')}>
                  <ItemIcon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}
            </>
          )}
        </nav>

        <NotificationsBell />
        <UserMenu />
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
