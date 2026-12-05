import { Routes } from '@angular/router';
import { ModuleOptionsComponent, ModuleMenuItem } from '../hr-modules/module-options/module-options.component';
import { CrudPageComponent } from '../hr-modules/crud-page/crud-page.component';
import { CORRECTION_PAGE, DAY_PAGE, DEVICE_PAGE, IP_PAGE, KIOSK_PAGE, MISSING_PAGE, PUNCH_PAGE, RULE_PAGE } from './attendance-plus.config';

/** Attendance Plus (v1.12.0) sub-menu: ESS pages first, then HR screens. */
export const ATTENDANCE_PLUS_MENU: ModuleMenuItem[] = [
  { path: 'my-attendance', label: 'My attendance', icon: 'fingerprint', selfService: true },
  { path: 'corrections', label: 'Corrections', icon: 'edit_calendar', selfService: true },
  { path: 'board', label: 'Daily board', icon: 'dashboard', model: 'attendance' },
  { path: 'days', label: 'Daily attendance', icon: 'fact_check', model: 'attendance' },
  { path: 'missing', label: 'Missing punches', icon: 'running_with_errors', model: 'attendance' },
  { path: 'punches', label: 'Punches', icon: 'touch_app', model: 'attendance' },
  { path: 'import', label: 'Import punches', icon: 'upload_file', model: 'attendance' },
  { path: 'rules', label: 'Attendance rules', icon: 'rule', model: 'attendance' },
  { path: 'devices', label: 'Devices', icon: 'router', model: 'attendance' },
  { path: 'kiosks', label: 'Kiosks', icon: 'tablet_mac', model: 'attendance' },
  { path: 'kiosk-pins', label: 'Kiosk PINs', icon: 'pin', model: 'attendance' },   // v1.51.0
  { path: 'networks', label: 'Office networks (IP)', icon: 'lan', model: 'attendance' },
  { path: 'photos', label: 'Punch photos', icon: 'photo_camera', model: 'attendance' },   // v1.49.0
  { path: 'overtime-law', label: 'Overtime law and reasons', icon: 'gavel', model: 'attendance' },
  { path: 'ramadan', label: 'Ramadan hours', icon: 'nights_stay', model: 'attendance' },   // v1.67.0 (item 25a)
];

const page = (path: string, config: any) => ({ path, component: CrudPageComponent, data: { config } });

/** Add `...ATTENDANCE_PLUS_ROUTES` to HR_MODULE_ROUTES (main-sidebar children). */
export const ATTENDANCE_PLUS_ROUTES: Routes = [
  {
    path: 'attendance-plus',
    component: ModuleOptionsComponent,
    data: { title: 'Attendance', base: '/main-sidebar/attendance-plus', menu: ATTENDANCE_PLUS_MENU },
    children: [
      { path: '', redirectTo: 'my-attendance', pathMatch: 'full' },
      { path: 'my-attendance', loadComponent: () => import('./my-attendance.component').then(m => m.MyAttendanceComponent) },
      { path: 'photos', loadComponent: () => import('./ap-v149.component').then(m => m.ApPhotosComponent) },               // v1.49.0
      { path: 'kiosk-pins', loadComponent: () => import('./ap-v151.component').then(m => m.ApKioskPinsComponent) },        // v1.51.0
      { path: 'overtime-law', loadComponent: () => import('./ap-v149.component').then(m => m.ApSetup149Component) },
      { path: 'ramadan', loadComponent: () => import('../time62/ramadan.component').then(m => m.T62RamadanComponent) },   // v1.67.0 (item 25a)
      page('corrections', CORRECTION_PAGE),
      { path: 'board', loadComponent: () => import('./daily-board.component').then(m => m.AttendanceBoardComponent) },
      page('days', DAY_PAGE),
      page('missing', MISSING_PAGE),
      page('punches', PUNCH_PAGE),
      { path: 'import', loadComponent: () => import('./punch-import.component').then(m => m.PunchImportComponent) },
      page('rules', RULE_PAGE),
      page('devices', DEVICE_PAGE),
      page('kiosks', KIOSK_PAGE),
      page('networks', IP_PAGE),
    ],
  },
];

/** Top-level route (app-routing.module.ts, NO AuthGuard – the kiosk token in the link identifies the device). */
export const ATTENDANCE_KIOSK_ROUTE = { path: 'attendance-kiosk/:token', loadComponent: () => import('./kiosk.component').then(m => m.AttendanceKioskComponent) };
