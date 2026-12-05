/** v1.29.0 – Workflow automation pages: /main-sidebar/automation/… */
import { Routes } from '@angular/router';
import { FlowRulesComponent, FlowTemplatesComponent } from './flow-pages.component';
import { FlowApprovalFlowsComponent } from './flow-approvals.component';

export const FLOW_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./flow-pages.component').then(m => m.FlowDashboardComponent), data: { title: 'Automation' } },
  { path: 'rules', component: FlowRulesComponent, data: { title: 'Workflow rules' } },
  { path: 'rules/:id', loadComponent: () => import('./flow-editor.component').then(m => m.FlowEditorComponent), data: { title: 'Workflow rule' } },
  { path: 'runs', loadComponent: () => import('./flow-pages.component').then(m => m.FlowRunsComponent), data: { title: 'Execution log' } },
  { path: 'scheduled', loadComponent: () => import('./flow-pages.component').then(m => m.FlowScheduledComponent), data: { title: 'Scheduled actions' } },
  { path: 'approvals', loadComponent: () => import('./flow-approvals.component').then(m => m.FlowApprovalsComponent), data: { title: 'Approvals' } },
  // v1.67.21 (item 1.62.8): Notifications and Approval rules per app, and the administrator's combined view of all apps.
  // The old addresses (Approval flows, Notification templates) open the combined views; the full-page lists stay reachable.
  { path: 'approval-rules', loadComponent: () => import('./flow-apps.component').then(m => m.FlowAppComponent), data: { title: 'Approval rules', kind: 'approvals' } },
  { path: 'notifications', loadComponent: () => import('./flow-apps.component').then(m => m.FlowAppComponent), data: { title: 'Notifications', kind: 'notifications' } },
  { path: 'app/:app/approvals', loadComponent: () => import('./flow-apps.component').then(m => m.FlowAppComponent), data: { title: 'Approval rules', kind: 'approvals' } },
  { path: 'app/:app/notifications', loadComponent: () => import('./flow-apps.component').then(m => m.FlowAppComponent), data: { title: 'Notifications', kind: 'notifications' } },
  { path: 'approval-flows', redirectTo: 'approval-rules', pathMatch: 'full' },
  { path: 'templates', redirectTo: 'notifications', pathMatch: 'full' },
  { path: 'approval-flows/list', component: FlowApprovalFlowsComponent, data: { title: 'Approval flows' } },
  { path: 'templates/list', component: FlowTemplatesComponent, data: { title: 'Notification templates' } },
  { path: 'audit', loadComponent: () => import('./flow-pages.component').then(m => m.FlowAuditComponent), data: { title: 'Configuration changes' } },
];
