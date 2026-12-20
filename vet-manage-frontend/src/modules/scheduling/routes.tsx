import { AppointmentModifyPage } from './appointments/modify/appointment-modify-page';
import { AppointmentRegisterRoute } from './appointments/appointment-register-route';
import { AppointmentsPage } from './appointments/appointments-page';
import { ClinicalAttentionPage } from './appointments/clinical-attention-page';
import type { ComponentType } from 'react';
import { Route } from 'react-router-dom';
import { RequirePermission } from '../auth/components/require-permission';
import { BlockRegisterPage } from './blocks/block-register-page';
import { BranchesPage } from './branches/branches-page';
import { BranchDetailPage } from './branches/branch-detail-page';
import { BranchEditPage } from './branches/branch-edit-page';
import { BranchRegisterPage } from './branches/branch-register-page';
import { ClinicServiceModifyPage } from './clinic-services/clinic-service-modify-page';
import { ClinicServiceRegisterPage } from './clinic-services/clinic-service-register-page';
import { ClinicServicesPage } from './clinic-services/clinic-services-page';
import { BlocksPage } from './blocks/blocks-page';
import { MyAvailabilityPage } from './my-availability/my-availability-page';
import { SCHEDULING_SECTIONS, type SchedulingPath } from './navigation';
import { RatesPage } from './rates/rates-page';
import { ResourcesPage } from './resources/resources-page';
import { RoomsPage } from './rooms/rooms-page';
import { RoomEditPage } from './rooms/room-edit-page';
import { RoomRegisterPage } from './rooms/room-register-page';
import { SaturdayShiftsPage } from './saturday-shifts/saturday-shifts-page';
import { WorkSchedulesPage } from './work-schedules/work-schedules-page';

import { CalendarPage } from './calendar/calendar-page';

const PAGES: Record<SchedulingPath, ComponentType> = {
  calendar: CalendarPage,
  appointments: AppointmentsPage,
  resources: ResourcesPage,
  'work-schedules': WorkSchedulesPage,
  'saturday-shifts': SaturdayShiftsPage,
  'my-availability': MyAvailabilityPage,
  blocks: BlocksPage,
  rates: RatesPage,
  'clinic-services': ClinicServicesPage,
  branches: BranchesPage,
  rooms: RoomsPage,
};

// Páginas de una sección que no aparecen en el menú, como los formularios de registro.
const SUBPAGES: { path: string; permission: string; Page: ComponentType }[] = [
  { path: 'branches/new', permission: 'branches:manage', Page: BranchRegisterPage },
  { path: 'branches/:id/edit', permission: 'branches:manage', Page: BranchEditPage },
  { path: 'branches/:id', permission: 'branches:manage', Page: BranchDetailPage },
  { path: 'blocks/new', permission: 'schedule-blocks:create', Page: BlockRegisterPage },
  { path: 'clinic-services/new', permission: 'services:manage', Page: ClinicServiceRegisterPage },
  { path: 'clinic-services/:id/edit', permission: 'services:manage', Page: ClinicServiceModifyPage },
  { path: 'rooms/new', permission: 'rooms:manage', Page: RoomRegisterPage },
  { path: 'rooms/:id/edit', permission: 'rooms:manage', Page: RoomEditPage },
  { path: 'appointments/new', permission: 'appointments:create', Page: AppointmentRegisterRoute },
  { path: 'appointments/:id/edit', permission: 'appointments:update', Page: AppointmentModifyPage },
  { path: 'appointments/:id/clinical-attention', permission: 'consultations:create', Page: ClinicalAttentionPage },
];

const routes = [
  ...SCHEDULING_SECTIONS.map(({ path, permission }) => ({ path, permission, Page: PAGES[path] })),
  ...SUBPAGES,
];

// Rutas de la agenda, cada una protegida con su permiso.
export const schedulingRoutes = routes.map(({ path, permission, Page }) => (
  <Route
    key={path}
    path={`appointments/${path}`}
    element={path === 'rates' ? <RatesPage /> : <RequirePermission permission={permission}><Page /></RequirePermission>}
  />
));
