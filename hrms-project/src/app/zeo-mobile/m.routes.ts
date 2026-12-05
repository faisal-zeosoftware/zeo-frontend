import { Routes } from '@angular/router';

/** v1.25.0 – the mobile app screens (/m/…). The Android / iPhone app opens /m; the same screens work in a phone browser. */
export const MOBILE_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./m-auth.component').then(m => m.MStartComponent), data: { title: 'ZEO' } },
  { path: 'connect', loadComponent: () => import('./m-auth.component').then(m => m.MConnectComponent), data: { title: 'Server' } },
  { path: 'login', loadComponent: () => import('./m-auth.component').then(m => m.MLoginComponent), data: { title: 'Sign in' } },
  { path: 'companies', loadComponent: () => import('./m-auth.component').then(m => m.MCompaniesComponent), data: { title: 'Companies' } },
  {
    path: '', loadComponent: () => import('./m-app.component').then(m => m.MShellComponent), children: [
      { path: 'home', loadComponent: () => import('./m-app.component').then(m => m.MHomeComponent), data: { title: 'Home' } },
      { path: 'attendance', loadComponent: () => import('./m-app.component').then(m => m.MAttendanceComponent), data: { title: 'Attendance' } },
      { path: 'leave', loadComponent: () => import('./m-app.component').then(m => m.MLeaveComponent), data: { title: 'Leave' } },
      { path: 'payslips', loadComponent: () => import('./m-app.component').then(m => m.MPayslipsComponent), data: { title: 'Payslips' } },
      { path: 'approvals', loadComponent: () => import('./m-app.component').then(m => m.MApprovalsComponent), data: { title: 'Approvals' } },
      { path: 'requests', loadComponent: () => import('./m-app.component').then(m => m.MRequestsComponent), data: { title: 'My requests' } },
      { path: 'more', loadComponent: () => import('./m-app.component').then(m => m.MMoreComponent), data: { title: 'More' } },
      { path: 'scan', loadComponent: () => import('./m-scan.component').then(m => m.MScanComponent), data: { title: 'Scan stock' } },
    ],
  },
];
