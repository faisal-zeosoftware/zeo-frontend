import { Routes } from '@angular/router';
import { ModuleMenuItem, ModuleOptionsComponent } from '../hr-modules/module-options/module-options.component';

/** v1.13.0 – Employee master tools (the employee tabs themselves live on the employee details page). */
export const EMPLOYEE_PROFILE_MENU: ModuleMenuItem[] = [
  { path: 'probation', label: 'Probation ending', icon: 'event_available', model: 'emp_master' },
  { path: 'identity-import', label: 'Import identity details', icon: 'upload_file', model: 'emp_master' },
  { path: 'document-files', label: 'Upload document files', icon: 'drive_folder_upload', model: 'emp_documents' },   // v1.53.2
  { path: 'code-numbering', label: 'Employee code numbering', icon: 'pin', model: 'emp_master' },
];

/** Add `...EMPLOYEE_PROFILE_ROUTES` to HR_MODULE_ROUTES (main-sidebar children): /main-sidebar/employee-master-tools/<page> */
export const EMPLOYEE_PROFILE_ROUTES: Routes = [
  {
    path: 'employee-master-tools',
    component: ModuleOptionsComponent,
    data: { title: 'Employee master', base: '/main-sidebar/employee-master-tools', menu: EMPLOYEE_PROFILE_MENU, appMenu: true },   // v1.62.0 people: keep the Employees menu
    children: [
      { path: '', redirectTo: 'probation', pathMatch: 'full' },
      { path: 'probation', loadComponent: () => import('./employee-profile-pages.component').then(m => m.ProbationDueComponent) },
      { path: 'identity-import', loadComponent: () => import('./employee-profile-pages.component').then(m => m.IdentityImportComponent) },
      { path: 'document-files', loadComponent: () => import('./z-doc-upload.component').then(m => m.DocUploadComponent) },   // v1.53.2 (own chunk)
      { path: 'code-numbering', loadComponent: () => import('./employee-profile-pages.component').then(m => m.EmpCodeSettingsComponent) },
    ],
  },
];
