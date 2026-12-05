import { Routes } from '@angular/router';

/** Children of the existing 'project-options' route: `children: [ ...existing, ...PROJECT_CONTROL_CHILDREN ]`. */
export const PROJECT_CONTROL_CHILDREN: Routes = [
  { path: 'my-timesheet', loadComponent: () => import('./my-timesheet.component').then(m => m.MyTimesheetComponent) },
  { path: 'timesheet-approvals', loadComponent: () => import('./timesheet-approvals.component').then(m => m.TimesheetApprovalsComponent) },
  { path: 'project-costing', loadComponent: () => import('./project-finance.component').then(m => m.ProjectFinanceComponent) },
];
